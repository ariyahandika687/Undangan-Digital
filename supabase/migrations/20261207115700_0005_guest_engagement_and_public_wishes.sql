-- ============================================================================
-- Migration 0005: Guest Engagement & Public Wishes (Tahap 6B)
-- ============================================================================
-- Sumber kebenaran : Tahap 6A — Arsitektur Database Final
--                    (Final Consistency Patched — Ready for Tahap 6B)
-- Prasyarat        :
--   - Migration 0001 (`20261206135100_0001_schemas_extensions_enums.sql`)
--   - Migration 0002 (`20261206142800_0002_core_tables_and_identity_foundation.sql`)
--   - Migration 0003 (`20261206143700_0003_commerce_and_custom_request_tables.sql`)
--   - Migration 0004 (`20261206151300_0004_invitation_engine_and_media_tables.sql`)
--
-- Ruang lingkup:
--   1. Tabel `public.invitation_rsvps` (data privat PII tamu)
--   2. Tabel `public.invitation_wishes` (ucapan tamu termoderasi, default pending)
--   3. View `public.public_invitation_wishes` (`WITH (security_invoker = true)`,
--      hanya 6 kolom aman tanpa `ip_hash`)
--   4. Index lookup untuk `invitation_rsvps`, `invitation_wishes`, serta index
--      lookup `public.invitation_media` yang belum dibuat pada Migration 0004.
--
-- Catatan arsitektur & dependency:
--   - `public.public_invitation_wishes` pada desain akhir Tahap 6A memakai
--     helper `private.is_invitation_published_and_active(invitation_id)`
--     (`SECURITY DEFINER`). Karena helper belum dibuat hingga migration
--     helper/triggers berikutnya, view pada migration ini menggunakan subquery
--     `EXISTS` ekuivalen terhadap `public.invitations` agar bebas error missing
--     function. Setelah `private.is_invitation_published_and_active(uuid)`
--     dibuat dan sebelum RLS `public.invitations` (`owner_id = (SELECT auth.uid())`)
--     diaktifkan, view ini wajib diselaraskan via `CREATE OR REPLACE VIEW` agar
--     role `authenticated` juga tetap dapat membaca ucapan publik melalui view
--     di bawah `security_invoker = true`.
--   - Belum ada function, RPC, trigger guard (`guard_rsvp_insert` /
--     `guard_wish_insert`), RLS policy, GRANT/REVOKE, maupun seed data pada
--     migration ini.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. `public.invitation_rsvps` (Konfirmasi Kehadiran Tamu — Privat / PII)
-- ----------------------------------------------------------------------------
-- Data RSVP bersifat privat (tidak ada view/baca publik). `ip_hash` hanya
-- untuk audit anti-spam sisi server dan tidak pernah diekspos ke frontend.
CREATE TABLE public.invitation_rsvps (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  invitation_id uuid NOT NULL REFERENCES public.invitations (id) ON DELETE CASCADE,
  guest_name text NOT NULL,
  guest_contact text NULL,
  attendance_status public.rsvp_attendance NOT NULL,
  guest_count smallint NOT NULL DEFAULT 1,
  private_note text NULL,
  ip_hash text NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT chk_invitation_rsvps_guest_name_len
    CHECK (char_length(btrim(guest_name)) BETWEEN 2 AND 100),
  CONSTRAINT chk_invitation_rsvps_guest_contact_len
    CHECK (guest_contact IS NULL OR char_length(btrim(guest_contact)) <= 100),
  -- Konsistensi jumlah tamu dengan status kehadiran: 0 bila `not_attending`,
  -- 1..20 bila `attending` atau `maybe`.
  CONSTRAINT chk_invitation_rsvps_guest_count_by_status
    CHECK (
      (attendance_status = 'not_attending' AND guest_count = 0)
      OR (attendance_status IN ('attending', 'maybe') AND guest_count BETWEEN 1 AND 20)
    ),
  CONSTRAINT chk_invitation_rsvps_private_note_len
    CHECK (private_note IS NULL OR char_length(private_note) <= 500)
);

CREATE INDEX idx_invitation_rsvps_invitation_created
  ON public.invitation_rsvps (invitation_id, created_at DESC);

CREATE INDEX idx_invitation_rsvps_invitation_attendance
  ON public.invitation_rsvps (invitation_id, attendance_status);

-- ----------------------------------------------------------------------------
-- 2. `public.invitation_wishes` (Ucapan & Doa Tamu — Termoderasi)
-- ----------------------------------------------------------------------------
-- Ucapan baru wajib berstatus pending (`is_approved = false`,
-- `is_hidden = false`) hingga disetujui pemilik undangan atau admin.
CREATE TABLE public.invitation_wishes (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  invitation_id uuid NOT NULL REFERENCES public.invitations (id) ON DELETE CASCADE,
  sender_name text NOT NULL,
  relationship text NULL,
  message text NOT NULL,
  is_approved boolean NOT NULL DEFAULT false,
  is_hidden boolean NOT NULL DEFAULT false,
  ip_hash text NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT chk_invitation_wishes_sender_name_len
    CHECK (char_length(btrim(sender_name)) BETWEEN 2 AND 80),
  CONSTRAINT chk_invitation_wishes_relationship_len
    CHECK (relationship IS NULL OR char_length(btrim(relationship)) <= 60),
  CONSTRAINT chk_invitation_wishes_message_len
    CHECK (char_length(btrim(message)) BETWEEN 3 AND 600)
);

CREATE INDEX idx_invitation_wishes_invitation_created
  ON public.invitation_wishes (invitation_id, created_at DESC);

CREATE INDEX idx_invitation_wishes_public_approved
  ON public.invitation_wishes (invitation_id, created_at DESC)
  WHERE is_approved = true AND is_hidden = false;

-- ----------------------------------------------------------------------------
-- 3. View `public.public_invitation_wishes` (6 Kolom Aman, `security_invoker`)
-- ----------------------------------------------------------------------------
-- Hanya memproyeksikan 6 kolom aman (tanpa `ip_hash`, `is_approved`,
-- `is_hidden`). Filter status undangan aktif memakai subquery `EXISTS`
-- sementara hingga helper `private.is_invitation_published_and_active(uuid)`
-- tersedia pada migration helper/triggers berikutnya.
CREATE VIEW public.public_invitation_wishes
WITH (security_invoker = true) AS
SELECT
  w.id,
  w.invitation_id,
  w.sender_name,
  w.relationship,
  w.message,
  w.created_at
FROM public.invitation_wishes AS w
WHERE w.is_approved = true
  AND w.is_hidden = false
  AND EXISTS (
    SELECT 1
    FROM public.invitations AS i
    WHERE i.id = w.invitation_id
      AND i.status = 'published'
      AND (i.expires_at IS NULL OR i.expires_at > pg_catalog.now())
  );

-- ----------------------------------------------------------------------------
-- 4. Index Lookup `public.invitation_media` (Melengkapi Migration 0004)
-- ----------------------------------------------------------------------------
-- Migration 0004 baru membuat PK (`id`) dan UNIQUE (`r2_object_key`).
-- Dua index berikut melayani query dashboard/CASCADE FK serta filter media
-- publik aktif (`visibility = 'public' AND upload_status = 'ready'`) pada
-- public loader `/{slug}` tanpa duplikasi.
CREATE INDEX idx_invitation_media_invitation_sort
  ON public.invitation_media (invitation_id, sort_order, created_at ASC);

CREATE INDEX idx_invitation_media_public_ready
  ON public.invitation_media (invitation_id, sort_order)
  WHERE visibility = 'public' AND upload_status = 'ready';
