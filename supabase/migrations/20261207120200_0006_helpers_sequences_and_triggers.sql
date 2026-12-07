-- ============================================================================
-- Migration 0006: Database Helpers, Sequences & Triggers (Tahap 6B)
-- ============================================================================
-- Sumber kebenaran : Tahap 6A — Arsitektur Database Final
--                    (Final Consistency Patched — Ready for Tahap 6B)
-- Prasyarat        :
--   - Migration 0001 (`20261206135100_0001_schemas_extensions_enums.sql`)
--   - Migration 0002 (`20261206142800_0002_core_tables_and_identity_foundation.sql`)
--   - Migration 0003 (`20261206143700_0003_commerce_and_custom_request_tables.sql`)
--   - Migration 0004 (`20261206151300_0004_invitation_engine_and_media_tables.sql`)
--   - Migration 0005 (`20261207115700_0005_guest_engagement_and_public_wishes.sql`)
--
-- Ruang lingkup:
--   1. 2 business sequences pada schema `private`:
--      - `private.order_number_seq`
--      - `private.custom_request_number_seq`
--   2. 5 helper functions pada schema `private` (`SECURITY DEFINER`,
--      `SET search_path = ''`, referensi fully qualified)
--   3. Pembaruan view `public.public_invitation_wishes` (`security_invoker = true`)
--      agar menggunakan `private.is_invitation_published_and_active(uuid)`
--   4. 13 trigger functions (`public.set_updated_at()` `SECURITY INVOKER` +
--      12 fungsi `private.*` `SECURITY DEFINER`, semua `SET search_path = ''`)
--   5. 21 trigger objects terpasang pada tabel target (8x `set_updated_at`,
--      2x deferred constraint trigger `verify_order_items_completeness`,
--      11x trigger lainnya)
--
-- Catatan keamanan penting:
--   - Custom PostgreSQL GUC (`app.invitation_insert_via_rpc`,
--     `app.status_via_rpc`, `app.refund_via_rpc`) hanya berfungsi sebagai
--     transaction-local control-flow marker / defense-in-depth, BUKAN
--     password, identitas pengguna, maupun mekanisme autentikasi. Batas
--     keamanan aktual ditegakkan oleh kombinasi GRANT/REVOKE, otorisasi
--     server Next.js, RPC SECURITY DEFINER terbatas, dan trigger validasi.
--   - Tidak ada RPC server (`public.rpc_server_*`), RLS policy, `ENABLE ROW
--     LEVEL SECURITY`, `GRANT EXECUTE` luas, maupun seed data pada migration
--     ini; rekonsiliasi privilege & RLS dilakukan pada Migration 0007.
-- ============================================================================

-- ============================================================================
-- BAGIAN 1: BUSINESS SEQUENCES (SCHEMA `private`)
-- ============================================================================

CREATE SEQUENCE private.order_number_seq
  AS bigint
  START WITH 1
  INCREMENT BY 1
  NO MINVALUE
  NO MAXVALUE
  CACHE 1;

CREATE SEQUENCE private.custom_request_number_seq
  AS bigint
  START WITH 1
  INCREMENT BY 1
  NO MINVALUE
  NO MAXVALUE
  CACHE 1;

-- ============================================================================
-- BAGIAN 2: 5 HELPER FUNCTIONS (SCHEMA `private`)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Helper 1: `private.is_invitation_published_and_active(uuid)`
-- ----------------------------------------------------------------------------
-- Mengevaluasi status `published` dan kedaluwarsa dinamis (`expires_at > now()`).
-- Dipanggil oleh RLS `TO anon`/`TO authenticated`, view
-- `public.public_invitation_wishes`, serta trigger RSVP & Wishes.
CREATE FUNCTION private.is_invitation_published_and_active(
  p_invitation_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_invitation_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.invitations AS i
      WHERE i.id = p_invitation_id
        AND i.status = 'published'::public.invitation_status
        AND (i.expires_at IS NULL OR i.expires_at > pg_catalog.now())
    )
  END;
$$;

-- ----------------------------------------------------------------------------
-- Helper 2: `private.is_invitation_owner(uuid)`
-- ----------------------------------------------------------------------------
-- Mengikat kepemilikan undangan secara ketat ke `auth.uid()` (anti-oracle).
CREATE FUNCTION private.is_invitation_owner(
  p_invitation_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_invitation_id IS NULL OR auth.uid() IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.invitations AS i
      WHERE i.id = p_invitation_id
        AND i.owner_id = auth.uid()
    )
  END;
$$;

-- ----------------------------------------------------------------------------
-- Helper 3: `private.is_invitation_editable_by_owner(uuid)`
-- ----------------------------------------------------------------------------
-- Mengizinkan edit oleh pemilik hanya pada status `draft`/`ready`, atau
-- `published` yang belum kedaluwarsa (`expires_at IS NULL OR expires_at > now()`).
-- Memblokir `archived` dan undangan `published` yang sudah melewati `expires_at`.
CREATE FUNCTION private.is_invitation_editable_by_owner(
  p_invitation_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_invitation_id IS NULL OR auth.uid() IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.invitations AS i
      WHERE i.id = p_invitation_id
        AND i.owner_id = auth.uid()
        AND (
          i.status IN ('draft'::public.invitation_status, 'ready'::public.invitation_status)
          OR (
            i.status = 'published'::public.invitation_status
            AND (i.expires_at IS NULL OR i.expires_at > pg_catalog.now())
          )
        )
    )
  END;
$$;

-- ----------------------------------------------------------------------------
-- Helper 4: `private.user_is_admin(uuid)`
-- ----------------------------------------------------------------------------
-- Hierarki role final: mengembalikan `true` bagi `admin` ATAU `super_admin`
-- sehingga akun yang hanya memiliki 1 baris role `super_admin` mewarisi
-- seluruh hak administratif normal di dalam RPC SECURITY DEFINER.
CREATE FUNCTION private.user_is_admin(
  p_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_user_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.user_roles AS ur
      WHERE ur.user_id = p_user_id
        AND ur.role IN ('admin'::public.app_role, 'super_admin'::public.app_role)
    )
  END;
$$;

-- ----------------------------------------------------------------------------
-- Helper 5: `private.generate_business_code(text)`
-- ----------------------------------------------------------------------------
-- Menghasilkan kode bisnis unik tanpa race condition berbasis sequence
-- internal di schema `private`:
--   - `'ORD'` -> `ORD-YYYYMM-000001` (menggunakan `private.order_number_seq`)
--   - `'CST'` -> `CST-YYYYMM-000001` (menggunakan `private.custom_request_number_seq`)
CREATE FUNCTION private.generate_business_code(
  p_prefix text
)
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_seq bigint;
  v_padded text;
BEGIN
  IF p_prefix = 'ORD' THEN
    v_seq := pg_catalog.nextval('private.order_number_seq');
  ELSIF p_prefix = 'CST' THEN
    v_seq := pg_catalog.nextval('private.custom_request_number_seq');
  ELSE
    RAISE EXCEPTION 'Unsupported business code prefix: %', COALESCE(p_prefix, '<NULL>');
  END IF;

  IF v_seq < 1000000 THEN
    v_padded := pg_catalog.lpad(v_seq::text, 6, '0');
  ELSE
    v_padded := v_seq::text;
  END IF;

  RETURN p_prefix
    || '-'
    || pg_catalog.to_char(pg_catalog.now() AT TIME ZONE 'UTC', 'YYYYMM')
    || '-'
    || v_padded;
END;
$$;

-- ============================================================================
-- BAGIAN 3: PEMBARUAN VIEW `public.public_invitation_wishes`
-- ============================================================================
-- Menyelaraskan view dengan spesifikasi final Tahap 6A menggunakan helper
-- `private.is_invitation_published_and_active(w.invitation_id)` sebelum RLS
-- diaktifkan pada Migration 0007 (tetap `security_invoker = true`, 6 kolom
-- aman, tanpa `ip_hash`).
CREATE OR REPLACE VIEW public.public_invitation_wishes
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
  AND private.is_invitation_published_and_active(w.invitation_id);

-- ============================================================================
-- BAGIAN 4: 13 TRIGGER FUNCTIONS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Trigger Function 1: `public.set_updated_at()` (`SECURITY INVOKER`)
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := pg_catalog.now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 2: `private.handle_new_user()`
-- ----------------------------------------------------------------------------
-- Membuat baris `public.profiles` dengan fallback nama deterministik (>= 2
-- karakter) dan memberikan role hardcoded `'customer'` di `public.user_roles`
-- (tidak pernah mempercayai field role di `raw_user_meta_data`).
CREATE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_candidate text;
  v_full_name text;
  v_email text;
BEGIN
  v_email := COALESCE(
    NULLIF(pg_catalog.btrim(NEW.email), ''),
    ''
  );

  v_candidate := NULLIF(pg_catalog.btrim(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '');
  IF v_candidate IS NOT NULL AND pg_catalog.char_length(v_candidate) >= 2 THEN
    v_full_name := v_candidate;
  ELSE
    v_candidate := NULLIF(pg_catalog.btrim(COALESCE(NEW.raw_user_meta_data ->> 'name', '')), '');
    IF v_candidate IS NOT NULL AND pg_catalog.char_length(v_candidate) >= 2 THEN
      v_full_name := v_candidate;
    ELSE
      v_candidate := pg_catalog.btrim(pg_catalog.split_part(v_email, '@', 1));
      IF pg_catalog.char_length(v_candidate) >= 2 THEN
        v_full_name := v_candidate;
      ELSE
        v_full_name := 'Pengguna Undangan';
      END IF;
    END IF;
  END IF;

  INSERT INTO public.profiles (id, full_name, email)
  VALUES (NEW.id, v_full_name, v_email)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'customer'::public.app_role)
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 3: `private.sync_profile_email()`
-- ----------------------------------------------------------------------------
-- Menyinkronkan perubahan `auth.users.email` ke `public.profiles.email`
-- menggunakan sintaks SQL valid `COALESCE(NULLIF(pg_catalog.btrim(...), ''), '')`.
CREATE FUNCTION private.sync_profile_email()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.email IS DISTINCT FROM OLD.email THEN
    UPDATE public.profiles
    SET email = COALESCE(
      NULLIF(pg_catalog.btrim(NEW.email), ''),
      ''
    )
    WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 4: `private.guard_template_version_immutability()`
-- ----------------------------------------------------------------------------
-- Melindungi versi template yang sudah dipublikasikan atau direferensikan oleh
-- `invitations` / `order_items` / `templates.current_version_id`.
-- Whitelist perubahan pasca-publikasi: hanya `changelog` dan `is_deprecated`.
CREATE FUNCTION private.guard_template_version_immutability()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_is_referenced boolean;
BEGIN
  v_is_referenced :=
    EXISTS (
      SELECT 1
      FROM public.invitations AS i
      WHERE i.template_id = OLD.template_id
        AND i.template_version_id = OLD.id
    )
    OR EXISTS (
      SELECT 1
      FROM public.order_items AS oi
      WHERE oi.template_id = OLD.template_id
        AND oi.template_version_id = OLD.id
    )
    OR EXISTS (
      SELECT 1
      FROM public.templates AS t
      WHERE t.id = OLD.template_id
        AND t.current_version_id = OLD.id
    );

  IF TG_OP = 'DELETE' THEN
    IF OLD.is_published THEN
      RAISE EXCEPTION 'Published template version cannot be deleted';
    END IF;

    IF v_is_referenced THEN
      RAISE EXCEPTION 'Referenced template version cannot be deleted';
    END IF;

    RETURN OLD;
  END IF;

  -- Kolom identitas versi selalu immutable bahkan saat draft (mengizinkan
  -- `created_by` menjadi NULL saat `ON DELETE SET NULL` dari `auth.users`).
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.template_id IS DISTINCT FROM OLD.template_id
     OR NEW.version_number IS DISTINCT FROM OLD.version_number
     OR (NEW.created_by IS NOT NULL AND NEW.created_by IS DISTINCT FROM OLD.created_by)
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'Template version identity fields are immutable';
  END IF;

  -- Setelah dipublikasikan atau direferensikan, seluruh kolom render-kritis
  -- dan status publikasi terkunci; hanya `changelog` & `is_deprecated` yang
  -- diizinkan berubah.
  IF OLD.is_published OR v_is_referenced THEN
    IF NEW.engine_key IS DISTINCT FROM OLD.engine_key
       OR NEW.content_schema_version IS DISTINCT FROM OLD.content_schema_version
       OR NEW.theme_config IS DISTINCT FROM OLD.theme_config
       OR NEW.features IS DISTINCT FROM OLD.features
       OR NEW.demo_payload IS DISTINCT FROM OLD.demo_payload
       OR NEW.is_published IS DISTINCT FROM OLD.is_published
       OR NEW.published_at IS DISTINCT FROM OLD.published_at
    THEN
      RAISE EXCEPTION 'Published or referenced template version is immutable (only changelog and is_deprecated may be updated)';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 5: `private.verify_order_items_completeness()`
-- ----------------------------------------------------------------------------
-- Deferred constraint trigger (dieksekusi saat COMMIT):
--   - Memvalidasi `template` order = tepat 2 item (1 `template` + 1
--     `service_package`) dan `custom` order = tepat 1 item (`custom_design`).
--   - Memvalidasi `quantity = 1` dan `COALESCE(SUM(line_total_idr), 0) = subtotal_idr`.
--   - Saat `order_items.order_id` berubah pada UPDATE, memvalidasi kedua order.
--   - Berhenti aman bila parent order sudah dihapus dalam transaksi yang sama.
CREATE FUNCTION private.verify_order_items_completeness()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order_ids uuid[];
  v_order_id uuid;
  v_order_type public.order_type;
  v_subtotal_idr bigint;
  v_total_count integer;
  v_template_count integer;
  v_package_count integer;
  v_custom_count integer;
  v_bad_qty_count integer;
  v_sum_line_total bigint;
BEGIN
  IF TG_TABLE_NAME = 'orders' THEN
    v_order_ids := ARRAY[NEW.id];
  ELSIF TG_TABLE_NAME = 'order_items' THEN
    IF TG_OP = 'INSERT' THEN
      v_order_ids := ARRAY[NEW.order_id];
    ELSIF TG_OP = 'DELETE' THEN
      v_order_ids := ARRAY[OLD.order_id];
    ELSIF NEW.order_id IS DISTINCT FROM OLD.order_id THEN
      v_order_ids := ARRAY[OLD.order_id, NEW.order_id];
    ELSE
      v_order_ids := ARRAY[NEW.order_id];
    END IF;
  ELSE
    RAISE EXCEPTION 'verify_order_items_completeness() attached to unexpected table: %', TG_TABLE_NAME;
  END IF;

  FOREACH v_order_id IN ARRAY v_order_ids
  LOOP
    SELECT o.order_type, o.subtotal_idr
    INTO v_order_type, v_subtotal_idr
    FROM public.orders AS o
    WHERE o.id = v_order_id;

    -- Parent order tidak ditemukan (misal dihapus bersih dalam transaksi yang sama).
    IF NOT FOUND THEN
      CONTINUE;
    END IF;

    SELECT
      pg_catalog.count(*)::integer,
      pg_catalog.count(*) FILTER (WHERE oi.item_type = 'template'::public.order_item_type)::integer,
      pg_catalog.count(*) FILTER (WHERE oi.item_type = 'service_package'::public.order_item_type)::integer,
      pg_catalog.count(*) FILTER (WHERE oi.item_type = 'custom_design'::public.order_item_type)::integer,
      pg_catalog.count(*) FILTER (WHERE oi.quantity <> 1)::integer,
      COALESCE(pg_catalog.sum(oi.line_total_idr), 0)::bigint
    INTO
      v_total_count,
      v_template_count,
      v_package_count,
      v_custom_count,
      v_bad_qty_count,
      v_sum_line_total
    FROM public.order_items AS oi
    WHERE oi.order_id = v_order_id;

    IF v_bad_qty_count > 0 THEN
      RAISE EXCEPTION 'Order % contains item with invalid quantity (MVP requires quantity = 1)', v_order_id;
    END IF;

    IF v_order_type = 'template'::public.order_type THEN
      IF v_total_count <> 2
         OR v_template_count <> 1
         OR v_package_count <> 1
         OR v_sum_line_total <> v_subtotal_idr
      THEN
        RAISE EXCEPTION
          'Template order % completeness violation (total=%, template=%, package=%, sum=%, subtotal=%)',
          v_order_id,
          v_total_count,
          v_template_count,
          v_package_count,
          v_sum_line_total,
          v_subtotal_idr;
      END IF;
    ELSIF v_order_type = 'custom'::public.order_type THEN
      IF v_total_count <> 1
         OR v_custom_count <> 1
         OR v_sum_line_total <> v_subtotal_idr
      THEN
        RAISE EXCEPTION
          'Custom order % completeness violation (total=%, custom_design=%, sum=%, subtotal=%)',
          v_order_id,
          v_total_count,
          v_custom_count,
          v_sum_line_total,
          v_subtotal_idr;
      END IF;
    END IF;
  END LOOP;

  RETURN NULL;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 6: `private.guard_order_immutability()`
-- ----------------------------------------------------------------------------
-- Menegakkan:
--   - Larangan DELETE pada order berstatus `paid` atau `refunded`.
--   - Immutability identitas order, serta nominal & snapshot pasca-`paid`.
--   - Matriks transisi `payment_status` & status terminal (`refunded`, `expired`,
--     `cancelled`).
--   - Transisi `paid -> refunded` hanya dari `order_status IN ('processing',
--     'completed')` menuju `order_status = 'cancelled'` dengan metadata refund
--     valid dan penanda kontrol alur `app.refund_via_rpc = 'true'`
--     (defense-in-depth, bukan mekanisme autentikasi mandiri).
CREATE FUNCTION private.guard_order_immutability()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.payment_status IN ('paid'::public.payment_status, 'refunded'::public.payment_status) THEN
      RAISE EXCEPTION 'Paid or refunded orders cannot be deleted';
    END IF;
    RETURN OLD;
  END IF;

  -- Identitas inti order selalu immutable.
  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.order_number IS DISTINCT FROM OLD.order_number
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.order_type IS DISTINCT FROM OLD.order_type
     OR NEW.custom_request_id IS DISTINCT FROM OLD.custom_request_id
     OR NEW.agreed_to_terms_at IS DISTINCT FROM OLD.agreed_to_terms_at
     OR NEW.created_at IS DISTINCT FROM OLD.created_at
  THEN
    RAISE EXCEPTION 'Order core identity fields are immutable';
  END IF;

  -- Status terminal order (`cancelled` & `expired`) dan status terminal
  -- pembayaran (`refunded` & `expired`) tidak boleh berpindah status lagi.
  IF OLD.order_status IN ('cancelled'::public.order_status, 'expired'::public.order_status)
     AND (
       NEW.order_status IS DISTINCT FROM OLD.order_status
       OR NEW.payment_status IS DISTINCT FROM OLD.payment_status
     )
  THEN
    RAISE EXCEPTION 'Terminal order status (%) cannot be transitioned', OLD.order_status;
  END IF;

  IF OLD.payment_status IN ('refunded'::public.payment_status, 'expired'::public.payment_status)
     AND NEW.payment_status IS DISTINCT FROM OLD.payment_status
  THEN
    RAISE EXCEPTION 'Terminal payment status (%) cannot be transitioned', OLD.payment_status;
  END IF;

  -- Validasi matriks transisi `payment_status`.
  IF NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
    IF OLD.payment_status = 'unpaid'::public.payment_status THEN
      IF NEW.payment_status NOT IN (
        'pending'::public.payment_status,
        'paid'::public.payment_status,
        'failed'::public.payment_status,
        'expired'::public.payment_status
      ) THEN
        RAISE EXCEPTION 'Invalid payment status transition: % -> %', OLD.payment_status, NEW.payment_status;
      END IF;
    ELSIF OLD.payment_status = 'pending'::public.payment_status THEN
      IF NEW.payment_status NOT IN (
        'paid'::public.payment_status,
        'failed'::public.payment_status,
        'expired'::public.payment_status
      ) THEN
        RAISE EXCEPTION 'Invalid payment status transition: % -> %', OLD.payment_status, NEW.payment_status;
      END IF;
    ELSIF OLD.payment_status = 'failed'::public.payment_status THEN
      IF NEW.payment_status NOT IN (
        'pending'::public.payment_status,
        'paid'::public.payment_status,
        'expired'::public.payment_status
      ) THEN
        RAISE EXCEPTION 'Invalid payment status transition: % -> %', OLD.payment_status, NEW.payment_status;
      END IF;
    ELSIF OLD.payment_status = 'paid'::public.payment_status THEN
      IF NEW.payment_status <> 'refunded'::public.payment_status THEN
        RAISE EXCEPTION 'Invalid payment status transition: % -> %', OLD.payment_status, NEW.payment_status;
      END IF;

      IF pg_catalog.current_setting('app.refund_via_rpc', true) IS DISTINCT FROM 'true' THEN
        RAISE EXCEPTION 'Refund transition requires official refund RPC flow';
      END IF;

      IF OLD.order_status NOT IN ('processing'::public.order_status, 'completed'::public.order_status)
         OR NEW.order_status <> 'cancelled'::public.order_status
      THEN
        RAISE EXCEPTION 'Refund requires order_status in (processing, completed) transitioning to cancelled';
      END IF;

      IF NEW.refunded_at IS NULL
         OR NEW.refund_reason IS NULL
         OR pg_catalog.char_length(pg_catalog.btrim(NEW.refund_reason)) < 5
      THEN
        RAISE EXCEPTION 'Refund requires refunded_at and refund_reason (minimum 5 characters)';
      END IF;
    ELSE
      RAISE EXCEPTION 'Invalid payment status transition: % -> %', OLD.payment_status, NEW.payment_status;
    END IF;
  END IF;

  -- Kunci nominal & snapshot pelanggan setelah order berstatus `paid` / `refunded`.
  IF OLD.payment_status IN ('paid'::public.payment_status, 'refunded'::public.payment_status) THEN
    IF NEW.customer_name IS DISTINCT FROM OLD.customer_name
       OR NEW.customer_whatsapp IS DISTINCT FROM OLD.customer_whatsapp
       OR NEW.customer_email IS DISTINCT FROM OLD.customer_email
       OR NEW.event_title IS DISTINCT FROM OLD.event_title
       OR NEW.event_date IS DISTINCT FROM OLD.event_date
       OR NEW.currency IS DISTINCT FROM OLD.currency
       OR NEW.subtotal_idr IS DISTINCT FROM OLD.subtotal_idr
       OR NEW.total_idr IS DISTINCT FROM OLD.total_idr
       OR NEW.paid_at IS DISTINCT FROM OLD.paid_at
       OR NEW.customer_notes IS DISTINCT FROM OLD.customer_notes
    THEN
      RAISE EXCEPTION 'Order financial totals and customer snapshot are immutable after payment';
    END IF;

    -- Order `completed` tidak boleh mundur ke status sebelumnya (hanya boleh
    -- ke `cancelled` bersama refund sah di atas).
    IF OLD.order_status = 'completed'::public.order_status
       AND NEW.order_status IS DISTINCT FROM 'completed'::public.order_status
       AND NOT (
         NEW.order_status = 'cancelled'::public.order_status
         AND NEW.payment_status = 'refunded'::public.payment_status
       )
    THEN
      RAISE EXCEPTION 'Completed order cannot transition to %', NEW.order_status;
    END IF;
  END IF;

  -- Setelah `refunded`, metadata refund (`refunded_at`, `refund_reason`)
  -- terkunci (mengizinkan `refunded_by` menjadi NULL saat `ON DELETE SET NULL`).
  IF OLD.payment_status = 'refunded'::public.payment_status THEN
    IF NEW.refunded_at IS DISTINCT FROM OLD.refunded_at
       OR NEW.refund_reason IS DISTINCT FROM OLD.refund_reason
       OR (NEW.refunded_by IS NOT NULL AND NEW.refunded_by IS DISTINCT FROM OLD.refunded_by)
    THEN
      RAISE EXCEPTION 'Refund metadata is immutable once order is refunded';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 7: `private.guard_order_items_immutability()`
-- ----------------------------------------------------------------------------
-- Memblokir seluruh INSERT, UPDATE, dan DELETE pada `public.order_items`
-- apabila parent order sudah berstatus `paid` atau `refunded`.
CREATE FUNCTION private.guard_order_items_immutability()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_locked boolean;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.orders AS o
      WHERE o.id = OLD.order_id
        AND o.payment_status IN ('paid'::public.payment_status, 'refunded'::public.payment_status)
    )
    INTO v_locked;

    IF v_locked THEN
      RAISE EXCEPTION 'Order items are immutable once parent order is paid or refunded';
    END IF;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    SELECT EXISTS (
      SELECT 1
      FROM public.orders AS o
      WHERE o.id = NEW.order_id
        AND o.payment_status IN ('paid'::public.payment_status, 'refunded'::public.payment_status)
    )
    INTO v_locked;

    IF v_locked THEN
      RAISE EXCEPTION 'Order items cannot be added or moved to a paid or refunded order';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 8: `private.validate_invitation_slug()`
-- ----------------------------------------------------------------------------
-- Menormalisasi slug ke lowercase/trimmed, memvalidasi format, dan menolak
-- slug yang terdaftar pada `public.reserved_slugs`.
CREATE FUNCTION private.validate_invitation_slug()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  NEW.slug := pg_catalog.lower(pg_catalog.btrim(NEW.slug));

  IF NEW.slug IS NULL
     OR pg_catalog.char_length(NEW.slug) NOT BETWEEN 3 AND 60
     OR NEW.slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  THEN
    RAISE EXCEPTION 'Invalid invitation slug format: %', COALESCE(NEW.slug, '<NULL>');
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.reserved_slugs AS rs
    WHERE rs.slug = NEW.slug
  ) THEN
    RAISE EXCEPTION 'Invitation slug "%" is reserved', NEW.slug;
  END IF;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 9: `private.guard_invitation_status_transition()`
-- ----------------------------------------------------------------------------
-- Menegakkan lifecycle 4 status operasional MVP (`draft`, `ready`, `published`,
-- `archived`), immutability `owner_id` & `order_id`, terminal `archived`,
-- konsistensi relasi order, serta pemeriksaan penanda kontrol alur transaksi
-- (`app.invitation_insert_via_rpc`, `app.status_via_rpc`, `app.refund_via_rpc`
-- sebagai defense-in-depth, bukan mekanisme autentikasi).
-- Catatan: enum `public.invitation_status` pada Migration 0001 hanya memiliki
-- 4 label (`draft`, `ready`, `published`, `archived`), sehingga `expired` dan
-- `suspended` telah ditolak langsung pada level tipe enum PostgreSQL.
CREATE FUNCTION private.guard_invitation_status_transition()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- Hanya status awal `draft` atau `ready` yang diizinkan pada INSERT.
    IF NEW.status NOT IN ('draft'::public.invitation_status, 'ready'::public.invitation_status) THEN
      RAISE EXCEPTION 'Invitation INSERT only allows status draft or ready (got %)', NEW.status;
    END IF;

    -- Penanda kontrol alur transaksi (defense-in-depth pelengkap pencabutan
    -- privilege INSERT dari `authenticated` dan `service_role`).
    IF pg_catalog.current_setting('app.invitation_insert_via_rpc', true) IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'Invitation INSERT must go through official creation RPC';
    END IF;

    -- Undangan berbasis order wajib menunjuk order milik owner yang sudah
    -- `paid` dan berada pada tahap `processing`.
    IF NEW.order_id IS NOT NULL THEN
      IF NOT EXISTS (
        SELECT 1
        FROM public.orders AS o
        WHERE o.id = NEW.order_id
          AND o.user_id = NEW.owner_id
          AND o.payment_status = 'paid'::public.payment_status
          AND o.order_status = 'processing'::public.order_status
      ) THEN
        RAISE EXCEPTION 'Order-linked invitation requires matching paid order in processing state';
      END IF;
    END IF;

    RETURN NEW;
  END IF;

  -- UPDATE: 1) Immutability mutlak `owner_id` & `order_id` dieksekusi PERTAMA.
  IF NEW.owner_id IS DISTINCT FROM OLD.owner_id
     OR NEW.order_id IS DISTINCT FROM OLD.order_id
  THEN
    RAISE EXCEPTION 'Invitation owner_id and order_id are immutable';
  END IF;

  -- UPDATE: 2) Status `archived` bersifat terminal.
  IF OLD.status = 'archived'::public.invitation_status
     AND NEW.status IS DISTINCT FROM 'archived'::public.invitation_status
  THEN
    RAISE EXCEPTION 'Archived invitation status is terminal';
  END IF;

  -- UPDATE: 3) Mutasi status wajib melalui jalur RPC (penanda `app.status_via_rpc`)
  -- dan hanya boleh mengikuti whitelist transisi MVP.
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    IF pg_catalog.current_setting('app.status_via_rpc', true) IS DISTINCT FROM 'true' THEN
      RAISE EXCEPTION 'Invitation status transition must go through official status RPC';
    END IF;

    IF NOT (
      (
        OLD.status IN ('draft'::public.invitation_status, 'ready'::public.invitation_status)
        AND NEW.status = 'published'::public.invitation_status
      )
      OR (
        OLD.status IN (
          'draft'::public.invitation_status,
          'ready'::public.invitation_status,
          'published'::public.invitation_status
        )
        AND NEW.status = 'archived'::public.invitation_status
      )
    ) THEN
      RAISE EXCEPTION 'Invalid invitation status transition: % -> %', OLD.status, NEW.status;
    END IF;
  END IF;

  -- UPDATE: 4) Validasi kepemilikan & status order bila `order_id IS NOT NULL`.
  IF NEW.order_id IS NOT NULL THEN
    IF NEW.status = 'archived'::public.invitation_status
       AND pg_catalog.current_setting('app.refund_via_rpc', true) = 'true'
       AND pg_catalog.current_setting('app.status_via_rpc', true) = 'true'
    THEN
      -- Jalur pengecualian pengarsipan atomik akibat refund.
      IF NOT EXISTS (
        SELECT 1
        FROM public.orders AS o
        WHERE o.id = NEW.order_id
          AND o.user_id = NEW.owner_id
          AND o.payment_status = 'refunded'::public.payment_status
          AND o.order_status = 'cancelled'::public.order_status
      ) THEN
        RAISE EXCEPTION 'Refund archive requires matching order with payment_status=refunded and order_status=cancelled';
      END IF;
    ELSE
      -- Semua jalur UPDATE lain (termasuk publikasi & arsip mandiri) wajib
      -- memiliki order `paid` milik `owner_id`.
      IF NOT EXISTS (
        SELECT 1
        FROM public.orders AS o
        WHERE o.id = NEW.order_id
          AND o.user_id = NEW.owner_id
          AND o.payment_status = 'paid'::public.payment_status
      ) THEN
        RAISE EXCEPTION 'Order-linked invitation update requires matching paid order owned by invitation owner';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 10: `private.bump_content_revision()`
-- ----------------------------------------------------------------------------
-- Menaikkan `revision_counter` secara otomatis, mencegah manipulasi manual,
-- menjaga immutability `invitation_id`, dan menyinkronkan `last_edited_by` +
-- `updated_at` pada `public.invitations`.
CREATE FUNCTION private.bump_content_revision()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.invitation_id IS DISTINCT FROM OLD.invitation_id THEN
    RAISE EXCEPTION 'invitation_contents.invitation_id is immutable';
  END IF;

  IF NEW.revision_counter IS DISTINCT FROM OLD.revision_counter THEN
    RAISE EXCEPTION 'revision_counter is managed automatically and cannot be modified manually';
  END IF;

  NEW.revision_counter := OLD.revision_counter + 1;
  NEW.updated_by := COALESCE(auth.uid(), NEW.updated_by);

  UPDATE public.invitations
  SET last_edited_by = COALESCE(NEW.updated_by, last_edited_by),
      updated_at = pg_catalog.now()
  WHERE id = NEW.invitation_id;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 11: `private.queue_r2_cleanup_on_media_delete()`
-- ----------------------------------------------------------------------------
-- Mencatat bucket & object key ke `private.r2_cleanup_queue` saat baris media
-- dihapus (termasuk melalui ON DELETE CASCADE dari `invitations`), dengan
-- `ON CONFLICT DO NOTHING` agar tidak merusak antrean retry yang sudah ada.
CREATE FUNCTION private.queue_r2_cleanup_on_media_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO private.r2_cleanup_queue (
    r2_bucket,
    r2_object_key,
    reason
  )
  VALUES (
    OLD.r2_bucket,
    OLD.r2_object_key,
    'media_deleted'
  )
  ON CONFLICT (r2_bucket, r2_object_key) DO NOTHING;

  RETURN NULL;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 12: `private.guard_rsvp_insert()`
-- ----------------------------------------------------------------------------
-- Defense-in-depth: RSVP hanya diterima bila undangan berstatus `published`,
-- belum kedaluwarsa (`expires_at IS NULL OR expires_at > now()`), dan
-- `is_rsvp_enabled = true`.
CREATE FUNCTION private.guard_rsvp_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NOT private.is_invitation_published_and_active(NEW.invitation_id)
     OR NOT EXISTS (
       SELECT 1
       FROM public.invitations AS i
       WHERE i.id = NEW.invitation_id
         AND i.is_rsvp_enabled = true
     )
  THEN
    RAISE EXCEPTION 'RSVP submission is not allowed for inactive or disabled invitation';
  END IF;

  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- Trigger Function 13: `private.guard_wish_insert()`
-- ----------------------------------------------------------------------------
-- Defense-in-depth: ucapan baru wajib berstatus pending (`is_approved = false`,
-- `is_hidden = false`), dan hanya diterima bila undangan `published`, belum
-- kedaluwarsa, serta `is_wishes_enabled = true`.
CREATE FUNCTION private.guard_wish_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.is_approved IS DISTINCT FROM false
     OR NEW.is_hidden IS DISTINCT FROM false
  THEN
    RAISE EXCEPTION 'New wish must have is_approved = false and is_hidden = false';
  END IF;

  IF NOT private.is_invitation_published_and_active(NEW.invitation_id)
     OR NOT EXISTS (
       SELECT 1
       FROM public.invitations AS i
       WHERE i.id = NEW.invitation_id
         AND i.is_wishes_enabled = true
     )
  THEN
    RAISE EXCEPTION 'Wish submission is not allowed for inactive or disabled invitation';
  END IF;

  RETURN NEW;
END;
$$;

-- ============================================================================
-- BAGIAN 5: 21 TRIGGER OBJECTS
-- ============================================================================

-- A. Timestamp `set_updated_at()` — 8 trigger objects
CREATE TRIGGER trg_profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_categories_set_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_templates_set_updated_at
  BEFORE UPDATE ON public.templates
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_service_packages_set_updated_at
  BEFORE UPDATE ON public.service_packages
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_custom_requests_set_updated_at
  BEFORE UPDATE ON public.custom_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_orders_set_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_invitations_set_updated_at
  BEFORE UPDATE ON public.invitations
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER trg_invitation_contents_set_updated_at
  BEFORE UPDATE ON public.invitation_contents
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- B. Supabase Auth (`auth.users`) — 2 trigger objects
CREATE TRIGGER trg_auth_users_handle_new_user
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_new_user();

CREATE TRIGGER trg_auth_users_sync_profile_email
  AFTER UPDATE OF email ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION private.sync_profile_email();

-- C. Template Version Immutability — 1 trigger object
CREATE TRIGGER trg_template_versions_guard_immutability
  BEFORE UPDATE OR DELETE ON public.template_versions
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_template_version_immutability();

-- D. Order Items Completeness (Deferred Constraint Triggers) — 2 trigger objects
CREATE CONSTRAINT TRIGGER trg_orders_verify_items_completeness
  AFTER INSERT OR UPDATE ON public.orders
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION private.verify_order_items_completeness();

CREATE CONSTRAINT TRIGGER trg_order_items_verify_completeness
  AFTER INSERT OR UPDATE OR DELETE ON public.order_items
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION private.verify_order_items_completeness();

-- E. Order & Order Items Immutability — 2 trigger objects
CREATE TRIGGER trg_orders_guard_immutability
  BEFORE UPDATE OR DELETE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_order_immutability();

CREATE TRIGGER trg_order_items_guard_immutability
  BEFORE INSERT OR UPDATE OR DELETE ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_order_items_immutability();

-- F. Invitation Slug & Lifecycle — 2 trigger objects
CREATE TRIGGER trg_invitations_validate_slug
  BEFORE INSERT OR UPDATE OF slug ON public.invitations
  FOR EACH ROW
  EXECUTE FUNCTION private.validate_invitation_slug();

CREATE TRIGGER trg_invitations_guard_status_transition
  BEFORE INSERT OR UPDATE OF status, owner_id, order_id ON public.invitations
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_invitation_status_transition();

-- G. Invitation Content Revision — 1 trigger object
CREATE TRIGGER trg_invitation_contents_bump_revision
  BEFORE UPDATE ON public.invitation_contents
  FOR EACH ROW
  EXECUTE FUNCTION private.bump_content_revision();

-- H. R2 Cleanup Queue on Media Delete — 1 trigger object
CREATE TRIGGER trg_invitation_media_queue_r2_cleanup
  AFTER DELETE ON public.invitation_media
  FOR EACH ROW
  EXECUTE FUNCTION private.queue_r2_cleanup_on_media_delete();

-- I. RSVP & Wishes Insert Guards — 2 trigger objects
CREATE TRIGGER trg_invitation_rsvps_guard_insert
  BEFORE INSERT ON public.invitation_rsvps
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_rsvp_insert();

CREATE TRIGGER trg_invitation_wishes_guard_insert
  BEFORE INSERT ON public.invitation_wishes
  FOR EACH ROW
  EXECUTE FUNCTION private.guard_wish_insert();
