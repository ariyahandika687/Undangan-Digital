-- ============================================================================
-- Migration 0004: Invitation Engine & Media Tables (Tahap 6B)
-- ============================================================================
-- Sumber kebenaran : Tahap 6A — Arsitektur Database Final
--                    (Final Consistency Patched — Ready for Tahap 6B)
-- Prasyarat        :
--   - Migration 0001 (`20261206135100_0001_schemas_extensions_enums.sql`)
--   - Migration 0002 (`20261206142800_0002_core_tables_and_identity_foundation.sql`)
--   - Migration 0003 (`20261206143700_0003_commerce_and_custom_request_tables.sql`)
--
-- Ruang lingkup (5 tabel: 4 di schema `public`, 1 di schema `private`):
--   1. `public.reserved_slugs`
--   2. `public.invitations`
--   3. `public.invitation_contents`
--   4. `public.invitation_media`
--   5. `private.r2_cleanup_queue`
--
-- Catatan arsitektur:
--   - `invitations.status` menggunakan enum `public.invitation_status` dengan 4
--     status operasional MVP (`draft`, `ready`, `published`, `archived`);
--     kedaluwarsa dievaluasi dinamis melalui `expires_at <= now()`.
--   - Immutability `owner_id`/`order_id`, validasi reserved slug, transisi
--     status via RPC, bump `revision_counter`, dan antrean cleanup R2 ditegakkan
--     oleh trigger pada migration terpisah berikutnya.
--   - Permission pada seluruh tabel mengikuti default privileges dari Migration
--     0001 (nol GRANT/REVOKE, RLS policy, function, RPC, trigger, view,
--     sequence, maupun seed data pada migration ini).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. `public.reserved_slugs` (Daftar Slug Sistem / Terlarang)
-- ----------------------------------------------------------------------------
CREATE TABLE public.reserved_slugs (
  slug text PRIMARY KEY,
  reason text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT chk_reserved_slugs_format
    CHECK (slug = lower(slug) AND slug ~ '^[a-z0-9.-]+$')
);

-- ----------------------------------------------------------------------------
-- 2. `public.invitations` (Entitas Utama Undangan Digital)
-- ----------------------------------------------------------------------------
-- `order_id` bersifat NULLable + UNIQUE agar undangan internal/showcase dapat
-- berdiri tanpa order (`order_id IS NULL`), sedangkan setiap order komersial
-- memprovisi paling banyak satu undangan.
CREATE TABLE public.invitations (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  slug text NOT NULL,
  order_id uuid NULL REFERENCES public.orders (id) ON DELETE RESTRICT,
  owner_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE RESTRICT,
  category_id uuid NOT NULL REFERENCES public.categories (id) ON DELETE RESTRICT,
  template_id uuid NOT NULL,
  template_version_id uuid NOT NULL,
  package_entitlements jsonb NOT NULL DEFAULT '{}'::jsonb,
  title text NOT NULL,
  event_date date NULL,
  status public.invitation_status NOT NULL DEFAULT 'draft',
  is_rsvp_enabled boolean NOT NULL DEFAULT true,
  is_wishes_enabled boolean NOT NULL DEFAULT true,
  published_at timestamptz NULL,
  expires_at timestamptz NULL,
  last_edited_by uuid NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  -- Composite FK ke `public.template_versions (template_id, id)` untuk
  -- menjamin pasangan template dan versi selalu valid dan tidak tertukar.
  CONSTRAINT fk_invitations_template_version
    FOREIGN KEY (template_id, template_version_id)
    REFERENCES public.template_versions (template_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT uq_invitations_slug
    UNIQUE (slug),
  CONSTRAINT uq_invitations_order_id
    UNIQUE (order_id),
  CONSTRAINT chk_invitations_slug_format
    CHECK (
      char_length(slug) BETWEEN 3 AND 60
      AND slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
    ),
  CONSTRAINT chk_invitations_entitlements_obj
    CHECK (jsonb_typeof(package_entitlements) = 'object')
);

CREATE INDEX idx_invitations_slug_published
  ON public.invitations (slug)
  WHERE status = 'published';

CREATE INDEX idx_invitations_owner_updated
  ON public.invitations (owner_id, updated_at DESC);

CREATE INDEX idx_invitations_expires_published
  ON public.invitations (expires_at)
  WHERE status = 'published' AND expires_at IS NOT NULL;

CREATE INDEX idx_invitations_template_version
  ON public.invitations (template_id, template_version_id);

-- ----------------------------------------------------------------------------
-- 3. `public.invitation_contents` (Konten JSONB 1:1 dengan `invitations`)
-- ----------------------------------------------------------------------------
CREATE TABLE public.invitation_contents (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  invitation_id uuid NOT NULL REFERENCES public.invitations (id) ON DELETE CASCADE,
  schema_version integer NOT NULL DEFAULT 1,
  content jsonb NOT NULL DEFAULT '{}'::jsonb,
  theme_overrides jsonb NOT NULL DEFAULT '{}'::jsonb,
  seo_meta jsonb NOT NULL DEFAULT '{}'::jsonb,
  revision_counter integer NOT NULL DEFAULT 1,
  updated_by uuid NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT uq_invitation_contents_invitation_id
    UNIQUE (invitation_id),
  CONSTRAINT chk_invitation_contents_schema_ver_pos
    CHECK (schema_version >= 1),
  CONSTRAINT chk_invitation_contents_content_obj
    CHECK (jsonb_typeof(content) = 'object'),
  -- Batas ukuran maksimum konten JSONB: 256 KB (262.144 byte UTF-8).
  CONSTRAINT chk_invitation_contents_content_size
    CHECK (octet_length(content::text) <= 262144),
  CONSTRAINT chk_invitation_contents_theme_obj
    CHECK (jsonb_typeof(theme_overrides) = 'object'),
  CONSTRAINT chk_invitation_contents_seo_obj
    CHECK (jsonb_typeof(seo_meta) = 'object'),
  CONSTRAINT chk_invitation_contents_revision_pos
    CHECK (revision_counter >= 1)
);

-- ----------------------------------------------------------------------------
-- 4. `public.invitation_media` (Metadata Aset Media 2-Bucket Cloudflare R2)
-- ----------------------------------------------------------------------------
CREATE TABLE public.invitation_media (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  invitation_id uuid NOT NULL REFERENCES public.invitations (id) ON DELETE CASCADE,
  uploaded_by uuid NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  media_type public.media_type NOT NULL,
  visibility public.media_visibility NOT NULL DEFAULT 'public',
  upload_status public.media_upload_status NOT NULL DEFAULT 'pending',
  r2_bucket text NOT NULL,
  r2_object_key text NOT NULL,
  public_url text NULL,
  mime_type text NOT NULL,
  file_size_bytes integer NOT NULL,
  width integer NULL,
  height integer NULL,
  alt_text text NULL,
  sort_order smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT uq_invitation_media_r2_object_key
    UNIQUE (r2_object_key),
  -- Pemisahan ketat 2 bucket R2: aset publik wajib di `invitation-public`
  -- dengan `public_url NOT NULL`; aset privat wajib di `invitation-private`
  -- dengan `public_url IS NULL` (diakses hanya via presigned GET URL).
  CONSTRAINT chk_invitation_media_r2_bucket_visibility
    CHECK (
      (
        visibility = 'public'
        AND r2_bucket = 'invitation-public'
        AND public_url IS NOT NULL
      )
      OR (
        visibility = 'private'
        AND r2_bucket = 'invitation-private'
        AND public_url IS NULL
      )
    ),
  -- Rentang ukuran file: 1 byte hingga 15 MiB (15.728.640 byte).
  CONSTRAINT chk_invitation_media_file_size
    CHECK (file_size_bytes BETWEEN 1 AND 15728640),
  CONSTRAINT chk_invitation_media_width_pos
    CHECK (width IS NULL OR width > 0),
  CONSTRAINT chk_invitation_media_height_pos
    CHECK (height IS NULL OR height > 0)
);

-- ----------------------------------------------------------------------------
-- 5. `private.r2_cleanup_queue` (Antrean Internal Penghapusan Objek R2)
-- ----------------------------------------------------------------------------
-- Tabel internal di schema `private` untuk mekanisme dequeue atomik berbasis
-- `lease_token`, `FOR UPDATE SKIP LOCKED`, dan retry backoff eksponensial.
CREATE TABLE private.r2_cleanup_queue (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  r2_bucket text NOT NULL,
  r2_object_key text NOT NULL,
  reason text NOT NULL,
  attempts smallint NOT NULL DEFAULT 0,
  last_error text NULL,
  lease_token uuid NULL,
  next_retry_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT uq_r2_cleanup_queue_bucket_key
    UNIQUE (r2_bucket, r2_object_key),
  CONSTRAINT chk_r2_cleanup_queue_bucket
    CHECK (r2_bucket IN ('invitation-public', 'invitation-private')),
  CONSTRAINT chk_r2_cleanup_queue_attempts_nonneg
    CHECK (attempts >= 0)
);

CREATE INDEX idx_r2_cleanup_queue_eligible
  ON private.r2_cleanup_queue (next_retry_at, created_at ASC)
  WHERE attempts < 10;
