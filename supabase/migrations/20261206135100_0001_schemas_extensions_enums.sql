-- ============================================================================
-- Migration 0001: Schemas, Extensions & Enums (Tahap 6B — Fondasi Database)
-- ============================================================================
-- Sumber kebenaran : Tahap 6A — Arsitektur Database Final
--                    (Final Consistency Patched — Ready for Tahap 6B)
-- Ruang lingkup    :
--   1. Schema `private` (dan hardening `CREATE` pada schema `public`)
--   2. Extension `pgcrypto` (di schema `extensions` sesuai praktik Supabase)
--   3. 13 tipe ENUM pada schema `public` (dengan validasi ketat bila sudah ada)
--   4. Permission dasar schema & `ALTER DEFAULT PRIVILEGES` terpisah per tipe objek
--
-- Catatan operasional penting:
--   - Schema `private` TIDAK otomatis tersembunyi dari PostgREST hanya karena
--     dibuat di PostgreSQL. Pastikan konfigurasi PostgREST (`pgrst.db_schemas` /
--     Supabase Dashboard -> Project Settings -> Data API -> Exposed schemas)
--     HANYA mengekspos schema `public` (jangan tambahkan `private`).
--   - `ALTER DEFAULT PRIVILEGES` tanpa klausa `FOR ROLE` berlaku untuk
--     `CURRENT_USER` (role aktual yang mengeksekusi migration ini, umumnya
--     `postgres` pada Supabase CLI / SQL Editor) dan bersifat NON-RETROAKTIF
--     (hanya memengaruhi objek yang dibuat setelah perintah ini oleh role yang
--     sama). Seluruh objek yang dibuat pada migration `0002`–`0007` tetap wajib
--     diberi `REVOKE`/`GRANT` eksplisit pada migration `0007`.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Schemas & Schema-Level Permissions (Least Privilege)
-- ----------------------------------------------------------------------------

-- Hardening schema `public`: cabut hak `CREATE` dari `PUBLIC` maupun role API
-- (termasuk bila sebelumnya diberikan secara langsung), sambil mempertahankan
-- `USAGE` untuk role API Supabase.
REVOKE CREATE ON SCHEMA public
  FROM PUBLIC, anon, authenticated, service_role;

GRANT USAGE ON SCHEMA public
  TO anon, authenticated, service_role;

-- Schema internal `private` untuk helper functions, sequence bisnis, dan
-- antrean cleanup R2 (dibuat pada migration berikutnya).
CREATE SCHEMA IF NOT EXISTS private;

-- Cabut seluruh privilege bawaan dari `PUBLIC` dan role API, lalu berikan HANYA
-- `USAGE` kepada `anon`, `authenticated`, dan `service_role` agar PostgreSQL
-- dapat me-resolve fungsi helper yang dipanggil di dalam RLS policy dan view
-- `public.public_invitation_wishes` (`security_invoker = true`).
-- Role API TIDAK diberi hak `CREATE` pada schema `private`.
REVOKE ALL ON SCHEMA private FROM PUBLIC;
REVOKE ALL ON SCHEMA private FROM anon, authenticated, service_role;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 2. Extensions (Hanya `pgcrypto` yang dibutuhkan arsitektur MVP)
-- ----------------------------------------------------------------------------
-- Pada project Supabase, extension standar ditempatkan di schema `extensions`.
-- Blok ini menentukan target schema (`extensions` jika tersedia, selain itu
-- `public`), memasang `pgcrypto` di target schema bila belum ada, dan
-- menggagalkan migration (RAISE EXCEPTION) apabila `pgcrypto` sudah terpasang
-- di schema yang berbeda (tidak memindahkan extension secara otomatis).
DO $$
DECLARE
  v_target_schema text;
  v_existing_schema text;
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_namespace
    WHERE nspname = 'extensions'
  ) THEN
    v_target_schema := 'extensions';
  ELSE
    v_target_schema := 'public';
  END IF;

  SELECT n.nspname
  INTO v_existing_schema
  FROM pg_catalog.pg_extension AS ext
  INNER JOIN pg_catalog.pg_namespace AS n
    ON n.oid = ext.extnamespace
  WHERE ext.extname = 'pgcrypto';

  IF v_existing_schema IS NULL THEN
    EXECUTE pg_catalog.format(
      'CREATE EXTENSION pgcrypto WITH SCHEMA %I',
      v_target_schema
    );
  ELSIF v_existing_schema <> v_target_schema THEN
    RAISE EXCEPTION
      'Extension pgcrypto is installed in schema %, expected schema %',
      v_existing_schema,
      v_target_schema;
  END IF;
END
$$;

-- ----------------------------------------------------------------------------
-- 3. Default Privileges (Terpisah per Tipe Objek — Non-Retroaktif)
-- ----------------------------------------------------------------------------
-- Di PostgreSQL:
--   a) `ON TABLES`, `ON SEQUENCES`, dan `ON FUNCTIONS` WAJIB dipisah ke
--      pernyataan `ALTER DEFAULT PRIVILEGES` tersendiri.
--   b) `REVOKE` per-schema TIDAK otomatis membatalkan global default privileges
--      (khususnya default global PostgreSQL berupa `EXECUTE ON FUNCTIONS` untuk
--      `PUBLIC`). Oleh karena itu global default privileges dicabut terlebih
--      dahulu sebelum penguatan per-schema.
--   c) Berlaku bagi `CURRENT_USER` (role pembuat objek yang menjalankan
--      migration ini). Jika migration selanjutnya dijalankan oleh role berbeda,
--      default privileges berikut tidak otomatis berlaku untuk role tersebut.

-- 3a. Global default privileges (berlaku untuk `CURRENT_USER` di semua schema)
ALTER DEFAULT PRIVILEGES
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

ALTER DEFAULT PRIVILEGES
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES
  REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES
  REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated, service_role;

-- 3b. Per-schema default privileges untuk schema `private`
ALTER DEFAULT PRIVILEGES IN SCHEMA private
  REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA private
  REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA private
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated, service_role;

-- 3c. Per-schema default privileges untuk schema `public`
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 4. 13 Tipe ENUM Aplikasi pada Schema `public`
-- ----------------------------------------------------------------------------
-- PostgreSQL tidak mendukung `CREATE TYPE IF NOT EXISTS`.
-- Blok deterministik di bawah ini:
--   - Membuat setiap ENUM jika belum ada di schema `public`.
--   - Jika nama tipe sudah ada, memverifikasi bahwa tipenya benar-benar ENUM
--     (`typtype = 'e'`) dan daftar label serta urutannya IDENTIK 100% dengan
--     spesifikasi. Jika berbeda, migration langsung gagal (RAISE EXCEPTION)
--     dan tidak pernah menyembunyikan error.
--   - Mencabut privilege default `PUBLIC` pada setiap tipe ENUM (baik yang
--     baru dibuat maupun yang sudah ada) dan memberikan `USAGE` secara eksplisit
--     hanya kepada role API Supabase (`anon`, `authenticated`, `service_role`).
--
-- Catatan `invitation_status`:
--   Hanya memuat 4 status operasional MVP: `draft`, `ready`, `published`,
--   `archived`. Nilai `expired` (dievaluasi dinamis via `expires_at <= now()`)
--   dan `suspended` (ditunda pasca-MVP) sengaja TIDAK disertakan dalam enum.
DO $$
DECLARE
  v_enum RECORD;
  v_type_oid oid;
  v_type_kind text;
  v_existing_labels text[];
BEGIN
  FOR v_enum IN
    SELECT *
    FROM (
      VALUES
        (
          'app_role',
          ARRAY['customer', 'admin', 'super_admin']::text[]
        ),
        (
          'template_status',
          ARRAY['draft', 'published', 'archived']::text[]
        ),
        (
          'template_visibility',
          ARRAY['catalog', 'custom_exclusive']::text[]
        ),
        (
          'order_type',
          ARRAY['template', 'custom']::text[]
        ),
        (
          'order_item_type',
          ARRAY['template', 'service_package', 'custom_design']::text[]
        ),
        (
          'order_status',
          ARRAY['pending', 'awaiting_payment', 'processing', 'completed', 'cancelled', 'expired']::text[]
        ),
        (
          'payment_status',
          ARRAY['unpaid', 'pending', 'paid', 'failed', 'expired', 'refunded']::text[]
        ),
        (
          'custom_request_status',
          ARRAY['submitted', 'in_review', 'quoted', 'approved', 'in_progress', 'completed', 'rejected', 'cancelled']::text[]
        ),
        (
          'invitation_status',
          ARRAY['draft', 'ready', 'published', 'archived']::text[]
        ),
        (
          'media_type',
          ARRAY['cover', 'gallery', 'portrait', 'audio', 'qr_gift', 'other']::text[]
        ),
        (
          'media_visibility',
          ARRAY['public', 'private']::text[]
        ),
        (
          'media_upload_status',
          ARRAY['pending', 'ready']::text[]
        ),
        (
          'rsvp_attendance',
          ARRAY['attending', 'not_attending', 'maybe']::text[]
        )
    ) AS defs(type_name, expected_labels)
  LOOP
    SELECT t.oid, t.typtype::text
    INTO v_type_oid, v_type_kind
    FROM pg_catalog.pg_type AS t
    INNER JOIN pg_catalog.pg_namespace AS n
      ON n.oid = t.typnamespace
    WHERE n.nspname = 'public'
      AND t.typname = v_enum.type_name;

    IF v_type_oid IS NULL THEN
      EXECUTE pg_catalog.format(
        'CREATE TYPE public.%I AS ENUM (%s)',
        v_enum.type_name,
        (
          SELECT pg_catalog.string_agg(pg_catalog.quote_literal(u.lbl), ', ' ORDER BY u.ord)
          FROM pg_catalog.unnest(v_enum.expected_labels) WITH ORDINALITY AS u(lbl, ord)
        )
      );
    ELSE
      IF v_type_kind <> 'e' THEN
        RAISE EXCEPTION
          'Existing type public.% is not an ENUM (typtype = %)',
          v_enum.type_name,
          v_type_kind;
      END IF;

      SELECT pg_catalog.array_agg(e.enumlabel::text ORDER BY e.enumsortorder)
      INTO v_existing_labels
      FROM pg_catalog.pg_enum AS e
      WHERE e.enumtypid = v_type_oid;

      IF v_existing_labels IS DISTINCT FROM v_enum.expected_labels THEN
        RAISE EXCEPTION
          'Existing enum public.% has labels %, expected %',
          v_enum.type_name,
          v_existing_labels,
          v_enum.expected_labels;
      END IF;
    END IF;

    -- Hardening privilege tipe ENUM (berlaku untuk tipe baru maupun existing):
    -- cabut `USAGE` otomatis dari `PUBLIC` dan berikan eksplisit kepada role API.
    EXECUTE pg_catalog.format(
      'REVOKE ALL ON TYPE public.%I FROM PUBLIC',
      v_enum.type_name
    );

    EXECUTE pg_catalog.format(
      'GRANT USAGE ON TYPE public.%I TO anon, authenticated, service_role',
      v_enum.type_name
    );
  END LOOP;
END
$$;
