-- ============================================================================
-- Migration 0002: Core Tables & Identity Foundation (Tahap 6B)
-- ============================================================================
-- Sumber kebenaran : Tahap 6A — Arsitektur Database Final
--                    (Final Consistency Patched — Ready for Tahap 6B)
-- Prasyarat        : Migration 0001 (`20261206135100_0001_schemas_extensions_enums.sql`)
--
-- Ruang lingkup (6 tabel pada schema `public`):
--   1. `public.profiles`
--   2. `public.user_roles`
--   3. `public.categories`
--   4. `public.templates`
--   5. `public.template_versions`
--   6. `public.service_packages`
--
-- Catatan arsitektur:
--   - Tabel dibuat secara deterministik tanpa `IF NOT EXISTS` agar setiap
--     perbedaan struktur existing langsung terlihat saat migrasi dijalankan.
--   - Relasi sirkular antara `public.templates.current_version_id` dan
--     `public.template_versions.template_id` diselesaikan dengan membuat
--     `public.templates` terlebih dahulu (dengan `current_version_id` nullable),
--     membuat `public.template_versions` beserta `UNIQUE (template_id, id)`,
--     lalu menambahkan composite FK `DEFERRABLE INITIALLY DEFERRED` pada
--     `public.templates`.
--   - Belum ada `GRANT`, RLS policy, function, helper, trigger, maupun seed
--     data pada migration ini; seluruhnya dibuat pada migration lanjutan
--     sesuai urutan arsitektur (mengandalkan default privileges dari 0001).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. `public.profiles` (Identitas 1:1 dengan `auth.users`)
-- ----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  whatsapp text NULL,
  avatar_url text NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT chk_profiles_full_name_len
    CHECK (char_length(btrim(full_name)) >= 2),
  CONSTRAINT chk_profiles_whatsapp_digits
    CHECK (whatsapp IS NULL OR whatsapp ~ '^[0-9]{10,15}$')
);

CREATE INDEX idx_profiles_email_lower
  ON public.profiles (lower(email));

-- ----------------------------------------------------------------------------
-- 2. `public.user_roles` (Pemetaan Role Aplikasi 1:N dengan `auth.users`)
-- ----------------------------------------------------------------------------
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'customer',
  granted_by uuid NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT uq_user_roles_user_role
    UNIQUE (user_id, role)
);

CREATE INDEX idx_user_roles_user_id
  ON public.user_roles (user_id);

CREATE INDEX idx_user_roles_role
  ON public.user_roles (role);

-- ----------------------------------------------------------------------------
-- 3. `public.categories` (8 Kategori Acara Platform)
-- ----------------------------------------------------------------------------
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  slug text NOT NULL,
  label text NOT NULL,
  description text NOT NULL,
  icon_key text NOT NULL,
  sort_order smallint NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT uq_categories_slug
    UNIQUE (slug),
  CONSTRAINT chk_categories_slug_kebab
    CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

CREATE INDEX idx_categories_active_sort
  ON public.categories (is_active, sort_order);

-- ----------------------------------------------------------------------------
-- 4. `public.templates` (Katalog Publik & Template Custom Eksklusif)
-- ----------------------------------------------------------------------------
-- `current_version_id` dibiarkan NULL saat draft sebelum versi pertama dibuat.
-- Composite FK `(id, current_version_id) -> template_versions(template_id, id)`
-- ditambahkan setelah tabel `public.template_versions` dibuat di bawah.
CREATE TABLE public.templates (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories (id) ON DELETE RESTRICT,
  slug text NOT NULL,
  name text NOT NULL,
  style_label text NOT NULL,
  tagline text NOT NULL,
  description text NOT NULL,
  base_price_idr bigint NOT NULL,
  thumbnail_url text NOT NULL,
  thumbnail_r2_key text NULL,
  thumbnail_alt text NOT NULL,
  badge_label text NULL,
  is_featured boolean NOT NULL DEFAULT false,
  is_popular boolean NOT NULL DEFAULT false,
  visibility public.template_visibility NOT NULL DEFAULT 'catalog',
  status public.template_status NOT NULL DEFAULT 'draft',
  current_version_id uuid NULL,
  published_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT uq_templates_slug
    UNIQUE (slug),
  CONSTRAINT chk_templates_base_price_nonneg
    CHECK (base_price_idr >= 0),
  CONSTRAINT chk_templates_published_requires_version
    CHECK (status <> 'published' OR (current_version_id IS NOT NULL AND published_at IS NOT NULL)),
  CONSTRAINT chk_templates_custom_exclusive_flags
    CHECK (visibility <> 'custom_exclusive' OR (is_featured = false AND is_popular = false))
);

CREATE INDEX idx_templates_catalog_browse
  ON public.templates (visibility, status, category_id, published_at DESC);

CREATE INDEX idx_templates_catalog_price
  ON public.templates (base_price_idr)
  WHERE visibility = 'catalog' AND status = 'published';

CREATE INDEX idx_templates_catalog_featured
  ON public.templates (published_at DESC)
  WHERE visibility = 'catalog' AND status = 'published' AND is_featured = true;

CREATE INDEX idx_templates_name_lower
  ON public.templates (lower(name));

-- ----------------------------------------------------------------------------
-- 5. `public.template_versions` (Versi Template Immutable untuk Renderer)
-- ----------------------------------------------------------------------------
-- `uq_template_versions_template_id_id (template_id, id)` menjadi target
-- composite FK dari `public.templates`, `public.order_items`, dan
-- `public.invitations` agar versi tidak pernah tertukar antar template.
CREATE TABLE public.template_versions (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES public.templates (id) ON DELETE RESTRICT,
  version_number integer NOT NULL,
  engine_key text NOT NULL,
  content_schema_version integer NOT NULL DEFAULT 1,
  theme_config jsonb NOT NULL,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  demo_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  changelog text NULL,
  is_published boolean NOT NULL DEFAULT false,
  is_deprecated boolean NOT NULL DEFAULT false,
  published_at timestamptz NULL,
  created_by uuid NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT uq_template_versions_template_version_num
    UNIQUE (template_id, version_number),
  CONSTRAINT uq_template_versions_template_id_id
    UNIQUE (template_id, id),
  CONSTRAINT chk_template_versions_version_num_pos
    CHECK (version_number >= 1),
  CONSTRAINT chk_template_versions_engine_key_format
    CHECK (engine_key ~ '^[a-z0-9-]+$'),
  CONSTRAINT chk_template_versions_schema_ver_pos
    CHECK (content_schema_version >= 1),
  CONSTRAINT chk_template_versions_theme_config_obj
    CHECK (jsonb_typeof(theme_config) = 'object'),
  CONSTRAINT chk_template_versions_features_arr
    CHECK (jsonb_typeof(features) = 'array'),
  CONSTRAINT chk_template_versions_demo_payload_obj
    CHECK (jsonb_typeof(demo_payload) = 'object'),
  CONSTRAINT chk_template_versions_published_at
    CHECK (NOT is_published OR published_at IS NOT NULL)
);

-- Composite FK sirkular pada `public.templates`:
-- - Menggunakan default `MATCH SIMPLE`, sehingga `current_version_id IS NULL`
--   diizinkan saat template berstatus `draft`.
-- - Saat `current_version_id IS NOT NULL`, wajib cocok dengan pasangan
--   `(template_id, id)` milik template itu sendiri di `public.template_versions`.
-- - `DEFERRABLE INITIALLY DEFERRED` memungkinkan pembuatan template `published`
--   beserta versi awalnya dalam 1 transaksi atomik dan divalidasi saat `COMMIT`.
ALTER TABLE public.templates
  ADD CONSTRAINT fk_templates_current_version
  FOREIGN KEY (id, current_version_id)
  REFERENCES public.template_versions (template_id, id)
  ON DELETE RESTRICT
  DEFERRABLE INITIALLY DEFERRED;

-- ----------------------------------------------------------------------------
-- 6. `public.service_packages` (Paket Layanan Essential / Signature / Concierge)
-- ----------------------------------------------------------------------------
CREATE TABLE public.service_packages (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  code text NOT NULL,
  name text NOT NULL,
  tagline text NOT NULL,
  additional_price_idr bigint NOT NULL DEFAULT 0,
  active_duration_days integer NULL,
  max_gallery_photos smallint NOT NULL DEFAULT 8,
  allows_background_music boolean NOT NULL DEFAULT false,
  includes_admin_input boolean NOT NULL DEFAULT false,
  features jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_recommended boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  sort_order smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT uq_service_packages_code
    UNIQUE (code),
  CONSTRAINT chk_service_packages_add_price_nonneg
    CHECK (additional_price_idr >= 0),
  CONSTRAINT chk_service_packages_duration_pos
    CHECK (active_duration_days IS NULL OR active_duration_days > 0),
  CONSTRAINT chk_service_packages_gallery_nonneg
    CHECK (max_gallery_photos >= 0),
  CONSTRAINT chk_service_packages_features_arr
    CHECK (jsonb_typeof(features) = 'array')
);
