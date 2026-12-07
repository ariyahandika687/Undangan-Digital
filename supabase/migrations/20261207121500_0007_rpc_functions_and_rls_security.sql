-- ============================================================================
-- Migration 0007: RPC Functions & RLS Security Policies (Tahap 6B)
-- ============================================================================
-- Sumber kebenaran : Tahap 6A — Arsitektur Database Final
--                    (Final Consistency Patched — Ready for Tahap 6B)
-- Prasyarat        :
--   - Migration 0001 (`20261206135100_0001_schemas_extensions_enums.sql`)
--   - Migration 0002 (`20261206142800_0002_core_tables_and_identity_foundation.sql`)
--   - Migration 0003 (`20261206143700_0003_commerce_and_custom_request_tables.sql`)
--   - Migration 0004 (`20261206151300_0004_invitation_engine_and_media_tables.sql`)
--   - Migration 0005 (`20261207115700_0005_guest_engagement_and_public_wishes.sql`)
--   - Migration 0006 (`20261207120200_0006_helpers_sequences_and_triggers.sql`)
--
-- Ruang lingkup:
--   1. Seluruh 15 fungsi `public.rpc_server_*` (`SECURITY DEFINER`,
--      `SET search_path = ''`, referensi fully qualified, atomik):
--      - Kategori A (Customer / Owner): #1, #2, #4, #9, #10
--      - Kategori B (Administratif)   : #3, #5, #6, #7, #8, #15 (+ admin #9, #10)
--      - Kategori C (Worker R2)       : #11, #12, #13 (tanpa `p_actor_id`)
--      - Kategori D (Public Loader)   : #14 (read-only allowlist minimal)
--   2. `ENABLE ROW LEVEL SECURITY` pada seluruh 15 tabel `public` (serta
--      hardening `private.r2_cleanup_queue`), `REVOKE ALL` diikuti explicit
--      least-privilege `GRANT` (column-level untuk `anon`, `authenticated`,
--      dan `service_role`), termasuk view `public.public_invitation_wishes`
--      dan isolasi sequences `private.*`.
--   3. Seluruh RLS policy terpisah `TO anon` vs `TO authenticated` (murni
--      kepemilikan customer; nol cabang admin pada RLS `authenticated`).
--   4. Rekonsiliasi menyeluruh privilege `EXECUTE` untuk seluruh 33 fungsi
--      (15 `public.rpc_server_*`, 5 helper `private.*`, dan 13 trigger
--      functions dari Migration 0006).
--
-- Catatan keamanan penting:
--   - Custom PostgreSQL GUC (`app.invitation_insert_via_rpc`,
--     `app.status_via_rpc`, `app.refund_via_rpc`) hanya dipakai sebagai
--     transaction-local control-flow marker / defense-in-depth, BUKAN bukti
--     autentikasi mandiri. Keamanan aktual ditegakkan oleh kombinasi
--     pencabutan privilege SQL (`REVOKE INSERT/UPDATE`), isolasi `EXECUTE`
--     RPC ke `service_role`, otorisasi server Next.js + validasi aktor/state
--     di dalam RPC `SECURITY DEFINER`, dan trigger integritas.
--   - Tidak ada penambahan tabel, enum, sequence, trigger, helper tambahan,
--     maupun seed data pada migration ini.
-- ============================================================================

-- ============================================================================
-- BAGIAN 1: 15 SERVER-ONLY RPC FUNCTIONS (`public.rpc_server_*`)
-- ============================================================================

-- ----------------------------------------------------------------------------
-- RPC 1 (Kategori A — Customer): `public.rpc_server_create_template_order`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_create_template_order(
  p_actor_id uuid,
  p_template_slug text,
  p_package_code text,
  p_customer_name text,
  p_customer_whatsapp text,
  p_customer_email text,
  p_event_title text,
  p_event_date date,
  p_customer_notes text
)
RETURNS public.orders
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_template_slug text;
  v_package_code text;
  v_customer_name text;
  v_customer_whatsapp text;
  v_customer_email text;
  v_event_title text;
  v_customer_notes text;
  v_template record;
  v_package record;
  v_entitlements jsonb;
  v_subtotal_idr bigint;
  v_order_number text;
  v_order public.orders;
BEGIN
  IF p_actor_id IS NULL THEN
    RAISE EXCEPTION 'Actor ID is required';
  END IF;

  v_template_slug := pg_catalog.lower(pg_catalog.btrim(COALESCE(p_template_slug, '')));
  v_package_code := pg_catalog.btrim(COALESCE(p_package_code, ''));
  v_customer_name := pg_catalog.btrim(COALESCE(p_customer_name, ''));
  v_customer_whatsapp := pg_catalog.btrim(COALESCE(p_customer_whatsapp, ''));
  v_customer_email := NULLIF(pg_catalog.btrim(COALESCE(p_customer_email, '')), '');
  v_event_title := pg_catalog.btrim(COALESCE(p_event_title, ''));
  v_customer_notes := NULLIF(pg_catalog.btrim(COALESCE(p_customer_notes, '')), '');

  IF pg_catalog.char_length(v_customer_name) < 2 THEN
    RAISE EXCEPTION 'Customer name must be at least 2 characters';
  END IF;

  IF v_customer_whatsapp !~ '^[0-9]{10,15}$' THEN
    RAISE EXCEPTION 'Customer WhatsApp must contain 10 to 15 digits';
  END IF;

  IF pg_catalog.char_length(v_event_title) < 3 THEN
    RAISE EXCEPTION 'Event title must be at least 3 characters';
  END IF;

  SELECT
    t.id AS template_id,
    t.slug AS template_slug,
    t.name AS template_name,
    t.category_id,
    t.base_price_idr,
    tv.id AS template_version_id,
    tv.version_number,
    tv.engine_key,
    tv.content_schema_version
  INTO v_template
  FROM public.templates AS t
  INNER JOIN public.template_versions AS tv
    ON tv.template_id = t.id
   AND tv.id = t.current_version_id
  WHERE t.slug = v_template_slug
    AND t.visibility = 'catalog'::public.template_visibility
    AND t.status = 'published'::public.template_status
    AND t.current_version_id IS NOT NULL
    AND tv.is_published = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Published catalog template not found for slug: %', v_template_slug;
  END IF;

  SELECT
    sp.id,
    sp.code,
    sp.name,
    sp.additional_price_idr,
    sp.active_duration_days,
    sp.max_gallery_photos,
    sp.allows_background_music,
    sp.includes_admin_input
  INTO v_package
  FROM public.service_packages AS sp
  WHERE sp.code = v_package_code
    AND sp.is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active service package not found for code: %', v_package_code;
  END IF;

  IF v_package.max_gallery_photos < 0 OR v_package.max_gallery_photos > 100 THEN
    RAISE EXCEPTION 'Service package max_gallery_photos out of valid range (0..100)';
  END IF;

  IF v_package.active_duration_days IS NOT NULL
     AND (v_package.active_duration_days < 1 OR v_package.active_duration_days > 3650)
  THEN
    RAISE EXCEPTION 'Service package active_duration_days out of valid range (1..3650)';
  END IF;

  v_entitlements := pg_catalog.jsonb_build_object(
    'max_gallery_photos', v_package.max_gallery_photos::integer,
    'allows_background_music', v_package.allows_background_music,
    'includes_admin_input', v_package.includes_admin_input,
    'active_duration_days', v_package.active_duration_days
  );

  v_subtotal_idr := v_template.base_price_idr + v_package.additional_price_idr;
  v_order_number := private.generate_business_code('ORD');

  INSERT INTO public.orders (
    order_number,
    user_id,
    order_type,
    custom_request_id,
    customer_name,
    customer_whatsapp,
    customer_email,
    event_title,
    event_date,
    currency,
    subtotal_idr,
    total_idr,
    order_status,
    payment_status,
    agreed_to_terms_at,
    customer_notes
  )
  VALUES (
    v_order_number,
    p_actor_id,
    'template'::public.order_type,
    NULL,
    v_customer_name,
    v_customer_whatsapp,
    v_customer_email,
    v_event_title,
    p_event_date,
    'IDR',
    v_subtotal_idr,
    v_subtotal_idr,
    'pending'::public.order_status,
    'unpaid'::public.payment_status,
    pg_catalog.now(),
    v_customer_notes
  )
  RETURNING * INTO v_order;

  INSERT INTO public.order_items (
    order_id,
    item_type,
    template_id,
    template_version_id,
    service_package_id,
    item_name,
    quantity,
    unit_price_idr,
    line_total_idr,
    product_snapshot
  )
  VALUES (
    v_order.id,
    'template'::public.order_item_type,
    v_template.template_id,
    v_template.template_version_id,
    NULL,
    v_template.template_name,
    1,
    v_template.base_price_idr,
    v_template.base_price_idr,
    pg_catalog.jsonb_build_object(
      'template_id', v_template.template_id,
      'template_slug', v_template.template_slug,
      'template_name', v_template.template_name,
      'category_id', v_template.category_id,
      'template_version_id', v_template.template_version_id,
      'version_number', v_template.version_number,
      'engine_key', v_template.engine_key,
      'content_schema_version', v_template.content_schema_version
    )
  );

  INSERT INTO public.order_items (
    order_id,
    item_type,
    template_id,
    template_version_id,
    service_package_id,
    item_name,
    quantity,
    unit_price_idr,
    line_total_idr,
    product_snapshot
  )
  VALUES (
    v_order.id,
    'service_package'::public.order_item_type,
    NULL,
    NULL,
    v_package.id,
    v_package.name,
    1,
    v_package.additional_price_idr,
    v_package.additional_price_idr,
    pg_catalog.jsonb_build_object(
      'service_package_id', v_package.id,
      'package_code', v_package.code,
      'package_name', v_package.name,
      'entitlements', v_entitlements
    )
  );

  RETURN v_order;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 2 (Kategori A — Customer): `public.rpc_server_create_custom_request`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_create_custom_request(
  p_actor_id uuid,
  p_category_slug text,
  p_customer_name text,
  p_whatsapp text,
  p_email text,
  p_event_date date,
  p_design_concept text,
  p_design_reference text,
  p_additional_notes text
)
RETURNS public.custom_requests
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_category_slug text;
  v_category_id uuid;
  v_customer_name text;
  v_whatsapp text;
  v_email text;
  v_design_concept text;
  v_design_reference text;
  v_additional_notes text;
  v_request_number text;
  v_request public.custom_requests;
BEGIN
  IF p_actor_id IS NULL THEN
    RAISE EXCEPTION 'Actor ID is required';
  END IF;

  v_category_slug := pg_catalog.lower(pg_catalog.btrim(COALESCE(p_category_slug, '')));
  v_customer_name := pg_catalog.btrim(COALESCE(p_customer_name, ''));
  v_whatsapp := pg_catalog.btrim(COALESCE(p_whatsapp, ''));
  v_email := NULLIF(pg_catalog.btrim(COALESCE(p_email, '')), '');
  v_design_concept := pg_catalog.btrim(COALESCE(p_design_concept, ''));
  v_design_reference := NULLIF(pg_catalog.btrim(COALESCE(p_design_reference, '')), '');
  v_additional_notes := NULLIF(pg_catalog.btrim(COALESCE(p_additional_notes, '')), '');

  IF pg_catalog.char_length(v_customer_name) < 2 THEN
    RAISE EXCEPTION 'Customer name must be at least 2 characters';
  END IF;

  IF v_whatsapp !~ '^[0-9]{10,15}$' THEN
    RAISE EXCEPTION 'WhatsApp number must contain 10 to 15 digits';
  END IF;

  IF pg_catalog.char_length(v_design_concept) < 15 THEN
    RAISE EXCEPTION 'Design concept must be at least 15 characters';
  END IF;

  SELECT c.id
  INTO v_category_id
  FROM public.categories AS c
  WHERE c.slug = v_category_slug
    AND c.is_active = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Active category not found for slug: %', v_category_slug;
  END IF;

  v_request_number := private.generate_business_code('CST');

  INSERT INTO public.custom_requests (
    request_number,
    user_id,
    customer_name,
    whatsapp,
    email,
    category_id,
    event_date,
    design_concept,
    design_reference,
    additional_notes,
    status
  )
  VALUES (
    v_request_number,
    p_actor_id,
    v_customer_name,
    v_whatsapp,
    v_email,
    v_category_id,
    p_event_date,
    v_design_concept,
    v_design_reference,
    v_additional_notes,
    'submitted'::public.custom_request_status
  )
  RETURNING * INTO v_request;

  RETURN v_request;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 3 (Kategori B — Administratif): `public.rpc_server_quote_custom_request`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_quote_custom_request(
  p_admin_id uuid,
  p_custom_request_id uuid,
  p_quoted_price_idr bigint,
  p_estimated_days smallint,
  p_quoted_entitlements jsonb,
  p_admin_notes text
)
RETURNS public.custom_requests
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_req public.custom_requests;
  v_key_count integer;
  v_unknown_key_count integer;
  v_max_photos_num numeric;
  v_duration_num numeric;
  v_duration_days integer;
  v_normalized_entitlements jsonb;
  v_admin_notes text;
BEGIN
  IF p_admin_id IS NULL OR NOT private.user_is_admin(p_admin_id) THEN
    RAISE EXCEPTION 'Admin authorization required';
  END IF;

  IF p_custom_request_id IS NULL THEN
    RAISE EXCEPTION 'Custom request ID is required';
  END IF;

  IF p_quoted_price_idr IS NULL OR p_quoted_price_idr < 0 THEN
    RAISE EXCEPTION 'Quoted price must be a non-negative integer';
  END IF;

  IF p_estimated_days IS NULL OR p_estimated_days <= 0 THEN
    RAISE EXCEPTION 'Estimated days must be greater than 0';
  END IF;

  -- Validasi ketat 4 key resmi `quoted_entitlements` (tanpa key hilang/ekstra).
  IF p_quoted_entitlements IS NULL
     OR pg_catalog.jsonb_typeof(p_quoted_entitlements) <> 'object'
  THEN
    RAISE EXCEPTION 'quoted_entitlements must be a JSON object';
  END IF;

  SELECT
    pg_catalog.count(*)::integer,
    pg_catalog.count(*) FILTER (
      WHERE k.key NOT IN (
        'max_gallery_photos',
        'allows_background_music',
        'includes_admin_input',
        'active_duration_days'
      )
    )::integer
  INTO v_key_count, v_unknown_key_count
  FROM pg_catalog.jsonb_object_keys(p_quoted_entitlements) AS k(key);

  IF v_key_count <> 4 OR v_unknown_key_count > 0 THEN
    RAISE EXCEPTION 'quoted_entitlements must contain exactly the 4 whitelisted keys';
  END IF;

  IF pg_catalog.jsonb_typeof(p_quoted_entitlements -> 'max_gallery_photos') <> 'number' THEN
    RAISE EXCEPTION 'max_gallery_photos must be an integer between 0 and 100';
  END IF;

  v_max_photos_num := (p_quoted_entitlements ->> 'max_gallery_photos')::numeric;
  IF pg_catalog.floor(v_max_photos_num) <> v_max_photos_num
     OR v_max_photos_num < 0
     OR v_max_photos_num > 100
  THEN
    RAISE EXCEPTION 'max_gallery_photos must be an integer between 0 and 100';
  END IF;

  IF pg_catalog.jsonb_typeof(p_quoted_entitlements -> 'allows_background_music') <> 'boolean' THEN
    RAISE EXCEPTION 'allows_background_music must be a boolean';
  END IF;

  IF pg_catalog.jsonb_typeof(p_quoted_entitlements -> 'includes_admin_input') <> 'boolean' THEN
    RAISE EXCEPTION 'includes_admin_input must be a boolean';
  END IF;

  IF pg_catalog.jsonb_typeof(p_quoted_entitlements -> 'active_duration_days') = 'null' THEN
    v_duration_days := NULL;
  ELSIF pg_catalog.jsonb_typeof(p_quoted_entitlements -> 'active_duration_days') = 'number' THEN
    v_duration_num := (p_quoted_entitlements ->> 'active_duration_days')::numeric;
    IF pg_catalog.floor(v_duration_num) <> v_duration_num
       OR v_duration_num < 1
       OR v_duration_num > 3650
    THEN
      RAISE EXCEPTION 'active_duration_days must be NULL or an integer between 1 and 3650';
    END IF;
    v_duration_days := v_duration_num::integer;
  ELSE
    RAISE EXCEPTION 'active_duration_days must be NULL or an integer between 1 and 3650';
  END IF;

  v_normalized_entitlements := pg_catalog.jsonb_build_object(
    'max_gallery_photos', v_max_photos_num::integer,
    'allows_background_music', (p_quoted_entitlements ->> 'allows_background_music')::boolean,
    'includes_admin_input', (p_quoted_entitlements ->> 'includes_admin_input')::boolean,
    'active_duration_days', v_duration_days
  );

  v_admin_notes := NULLIF(pg_catalog.btrim(COALESCE(p_admin_notes, '')), '');

  SELECT cr.*
  INTO v_req
  FROM public.custom_requests AS cr
  WHERE cr.id = p_custom_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Custom request not found: %', p_custom_request_id;
  END IF;

  IF v_req.status NOT IN (
    'submitted'::public.custom_request_status,
    'in_review'::public.custom_request_status
  ) THEN
    RAISE EXCEPTION 'Custom request in status % cannot be quoted', v_req.status;
  END IF;

  UPDATE public.custom_requests
  SET quoted_price_idr = p_quoted_price_idr,
      estimated_days = p_estimated_days,
      quoted_entitlements = v_normalized_entitlements,
      reviewed_by = p_admin_id,
      admin_notes = COALESCE(v_admin_notes, admin_notes),
      status = 'quoted'::public.custom_request_status
  WHERE id = p_custom_request_id
  RETURNING * INTO v_req;

  RETURN v_req;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 4 (Kategori A — Customer):
-- `public.rpc_server_approve_custom_request_and_create_order`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_approve_custom_request_and_create_order(
  p_actor_id uuid,
  p_custom_request_id uuid,
  p_event_title text,
  p_customer_notes text
)
RETURNS public.orders
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_req public.custom_requests;
  v_event_title text;
  v_customer_notes text;
  v_order_number text;
  v_order public.orders;
BEGIN
  IF p_actor_id IS NULL THEN
    RAISE EXCEPTION 'Actor ID is required';
  END IF;

  IF p_custom_request_id IS NULL THEN
    RAISE EXCEPTION 'Custom request ID is required';
  END IF;

  v_event_title := pg_catalog.btrim(COALESCE(p_event_title, ''));
  v_customer_notes := NULLIF(pg_catalog.btrim(COALESCE(p_customer_notes, '')), '');

  IF pg_catalog.char_length(v_event_title) < 3 THEN
    RAISE EXCEPTION 'Event title must be at least 3 characters';
  END IF;

  SELECT cr.*
  INTO v_req
  FROM public.custom_requests AS cr
  WHERE cr.id = p_custom_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Custom request not found: %', p_custom_request_id;
  END IF;

  IF v_req.user_id <> p_actor_id THEN
    RAISE EXCEPTION 'Forbidden: custom request does not belong to actor';
  END IF;

  IF v_req.status <> 'quoted'::public.custom_request_status THEN
    RAISE EXCEPTION 'Custom request must be in quoted status to approve (current: %)', v_req.status;
  END IF;

  IF v_req.converted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Custom request has already been converted into an order';
  END IF;

  IF v_req.quoted_price_idr IS NULL
     OR v_req.estimated_days IS NULL
     OR v_req.quoted_entitlements IS NULL
  THEN
    RAISE EXCEPTION 'Custom request quote is incomplete';
  END IF;

  v_order_number := private.generate_business_code('ORD');

  INSERT INTO public.orders (
    order_number,
    user_id,
    order_type,
    custom_request_id,
    customer_name,
    customer_whatsapp,
    customer_email,
    event_title,
    event_date,
    currency,
    subtotal_idr,
    total_idr,
    order_status,
    payment_status,
    agreed_to_terms_at,
    customer_notes
  )
  VALUES (
    v_order_number,
    p_actor_id,
    'custom'::public.order_type,
    v_req.id,
    v_req.customer_name,
    v_req.whatsapp,
    v_req.email,
    v_event_title,
    v_req.event_date,
    'IDR',
    v_req.quoted_price_idr,
    v_req.quoted_price_idr,
    'awaiting_payment'::public.order_status,
    'unpaid'::public.payment_status,
    pg_catalog.now(),
    v_customer_notes
  )
  RETURNING * INTO v_order;

  INSERT INTO public.order_items (
    order_id,
    item_type,
    template_id,
    template_version_id,
    service_package_id,
    item_name,
    quantity,
    unit_price_idr,
    line_total_idr,
    product_snapshot
  )
  VALUES (
    v_order.id,
    'custom_design'::public.order_item_type,
    NULL,
    NULL,
    NULL,
    'Desain Undangan Custom (' || v_req.request_number || ')',
    1,
    v_req.quoted_price_idr,
    v_req.quoted_price_idr,
    pg_catalog.jsonb_build_object(
      'custom_request_id', v_req.id,
      'request_number', v_req.request_number,
      'category_id', v_req.category_id,
      'estimated_days', v_req.estimated_days,
      'entitlements', v_req.quoted_entitlements
    )
  );

  UPDATE public.custom_requests
  SET status = 'approved'::public.custom_request_status,
      converted_at = pg_catalog.now()
  WHERE id = p_custom_request_id;

  RETURN v_order;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 5 (Kategori B — Administratif):
-- `public.rpc_server_mark_template_order_paid_and_provision`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_mark_template_order_paid_and_provision(
  p_admin_id uuid,
  p_order_id uuid,
  p_initial_slug text
)
RETURNS public.invitations
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order public.orders;
  v_template_item record;
  v_package_item record;
  v_category_id uuid;
  v_content_schema_version integer;
  v_entitlements jsonb;
  v_key_count integer;
  v_unknown_key_count integer;
  v_max_photos_num numeric;
  v_duration_num numeric;
  v_duration_days integer;
  v_normalized_entitlements jsonb;
  v_invitation public.invitations;
BEGIN
  IF p_admin_id IS NULL OR NOT private.user_is_admin(p_admin_id) THEN
    RAISE EXCEPTION 'Admin authorization required';
  END IF;

  IF p_order_id IS NULL THEN
    RAISE EXCEPTION 'Order ID is required';
  END IF;

  SELECT o.*
  INTO v_order
  FROM public.orders AS o
  WHERE o.id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  IF v_order.order_type <> 'template'::public.order_type THEN
    RAISE EXCEPTION 'Order % is not a template order', p_order_id;
  END IF;

  IF NOT (
    (
      v_order.order_status = 'pending'::public.order_status
      AND v_order.payment_status = 'unpaid'::public.payment_status
    )
    OR (
      v_order.order_status = 'awaiting_payment'::public.order_status
      AND v_order.payment_status IN (
        'unpaid'::public.payment_status,
        'pending'::public.payment_status,
        'failed'::public.payment_status
      )
    )
  ) THEN
    RAISE EXCEPTION
      'Order % cannot be marked paid from state (order_status=%, payment_status=%)',
      p_order_id,
      v_order.order_status,
      v_order.payment_status;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.invitations AS i
    WHERE i.order_id = p_order_id
  ) THEN
    RAISE EXCEPTION 'Invitation already provisioned for order %', p_order_id;
  END IF;

  SELECT oi.template_id, oi.template_version_id
  INTO v_template_item
  FROM public.order_items AS oi
  WHERE oi.order_id = p_order_id
    AND oi.item_type = 'template'::public.order_item_type;

  IF NOT FOUND
     OR v_template_item.template_id IS NULL
     OR v_template_item.template_version_id IS NULL
  THEN
    RAISE EXCEPTION 'Template order item missing for order %', p_order_id;
  END IF;

  SELECT oi.product_snapshot -> 'entitlements' AS entitlements
  INTO v_package_item
  FROM public.order_items AS oi
  WHERE oi.order_id = p_order_id
    AND oi.item_type = 'service_package'::public.order_item_type;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Service package order item missing for order %', p_order_id;
  END IF;

  v_entitlements := v_package_item.entitlements;
  IF v_entitlements IS NULL
     OR pg_catalog.jsonb_typeof(v_entitlements) <> 'object'
  THEN
    RAISE EXCEPTION 'Service package entitlements snapshot is missing or invalid';
  END IF;

  SELECT
    pg_catalog.count(*)::integer,
    pg_catalog.count(*) FILTER (
      WHERE k.key NOT IN (
        'max_gallery_photos',
        'allows_background_music',
        'includes_admin_input',
        'active_duration_days'
      )
    )::integer
  INTO v_key_count, v_unknown_key_count
  FROM pg_catalog.jsonb_object_keys(v_entitlements) AS k(key);

  IF v_key_count <> 4 OR v_unknown_key_count > 0 THEN
    RAISE EXCEPTION 'Service package entitlements must contain exactly the 4 whitelisted keys';
  END IF;

  IF pg_catalog.jsonb_typeof(v_entitlements -> 'max_gallery_photos') <> 'number' THEN
    RAISE EXCEPTION 'Service package max_gallery_photos is invalid';
  END IF;
  v_max_photos_num := (v_entitlements ->> 'max_gallery_photos')::numeric;
  IF pg_catalog.floor(v_max_photos_num) <> v_max_photos_num
     OR v_max_photos_num < 0
     OR v_max_photos_num > 100
  THEN
    RAISE EXCEPTION 'Service package max_gallery_photos out of range (0..100)';
  END IF;

  IF pg_catalog.jsonb_typeof(v_entitlements -> 'allows_background_music') <> 'boolean'
     OR pg_catalog.jsonb_typeof(v_entitlements -> 'includes_admin_input') <> 'boolean'
  THEN
    RAISE EXCEPTION 'Service package boolean entitlement flags are invalid';
  END IF;

  IF pg_catalog.jsonb_typeof(v_entitlements -> 'active_duration_days') = 'null' THEN
    v_duration_days := NULL;
  ELSIF pg_catalog.jsonb_typeof(v_entitlements -> 'active_duration_days') = 'number' THEN
    v_duration_num := (v_entitlements ->> 'active_duration_days')::numeric;
    IF pg_catalog.floor(v_duration_num) <> v_duration_num
       OR v_duration_num < 1
       OR v_duration_num > 3650
    THEN
      RAISE EXCEPTION 'Service package active_duration_days out of range (1..3650)';
    END IF;
    v_duration_days := v_duration_num::integer;
  ELSE
    RAISE EXCEPTION 'Service package active_duration_days is invalid';
  END IF;

  v_normalized_entitlements := pg_catalog.jsonb_build_object(
    'max_gallery_photos', v_max_photos_num::integer,
    'allows_background_music', (v_entitlements ->> 'allows_background_music')::boolean,
    'includes_admin_input', (v_entitlements ->> 'includes_admin_input')::boolean,
    'active_duration_days', v_duration_days
  );

  SELECT t.category_id, tv.content_schema_version
  INTO v_category_id, v_content_schema_version
  FROM public.templates AS t
  INNER JOIN public.template_versions AS tv
    ON tv.template_id = t.id
   AND tv.id = v_template_item.template_version_id
  WHERE t.id = v_template_item.template_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Template version reference invalid for order %', p_order_id;
  END IF;

  UPDATE public.orders
  SET payment_status = 'paid'::public.payment_status,
      paid_at = pg_catalog.now(),
      order_status = 'processing'::public.order_status
  WHERE id = p_order_id;

  -- Transaction-local control-flow marker (defense-in-depth pelengkap REVOKE INSERT).
  PERFORM pg_catalog.set_config('app.invitation_insert_via_rpc', 'true', true);

  INSERT INTO public.invitations (
    slug,
    order_id,
    owner_id,
    category_id,
    template_id,
    template_version_id,
    package_entitlements,
    title,
    event_date,
    status,
    last_edited_by
  )
  VALUES (
    p_initial_slug,
    p_order_id,
    v_order.user_id,
    v_category_id,
    v_template_item.template_id,
    v_template_item.template_version_id,
    v_normalized_entitlements,
    v_order.event_title,
    v_order.event_date,
    'draft'::public.invitation_status,
    p_admin_id
  )
  RETURNING * INTO v_invitation;

  PERFORM pg_catalog.set_config('app.invitation_insert_via_rpc', '', true);

  INSERT INTO public.invitation_contents (
    invitation_id,
    schema_version,
    content,
    theme_overrides,
    seo_meta,
    updated_by
  )
  VALUES (
    v_invitation.id,
    v_content_schema_version,
    '{}'::jsonb,
    '{}'::jsonb,
    '{}'::jsonb,
    p_admin_id
  );

  UPDATE public.orders
  SET order_status = 'completed'::public.order_status
  WHERE id = p_order_id;

  RETURN v_invitation;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 6 (Kategori B — Administratif): `public.rpc_server_mark_custom_order_paid`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_mark_custom_order_paid(
  p_admin_id uuid,
  p_order_id uuid
)
RETURNS public.orders
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order public.orders;
BEGIN
  IF p_admin_id IS NULL OR NOT private.user_is_admin(p_admin_id) THEN
    RAISE EXCEPTION 'Admin authorization required';
  END IF;

  IF p_order_id IS NULL THEN
    RAISE EXCEPTION 'Order ID is required';
  END IF;

  SELECT o.*
  INTO v_order
  FROM public.orders AS o
  WHERE o.id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  IF v_order.order_type <> 'custom'::public.order_type THEN
    RAISE EXCEPTION 'Order % is not a custom order', p_order_id;
  END IF;

  IF NOT (
    (
      v_order.order_status = 'pending'::public.order_status
      AND v_order.payment_status = 'unpaid'::public.payment_status
    )
    OR (
      v_order.order_status = 'awaiting_payment'::public.order_status
      AND v_order.payment_status IN (
        'unpaid'::public.payment_status,
        'pending'::public.payment_status,
        'failed'::public.payment_status
      )
    )
  ) THEN
    RAISE EXCEPTION
      'Custom order % cannot be marked paid from state (order_status=%, payment_status=%)',
      p_order_id,
      v_order.order_status,
      v_order.payment_status;
  END IF;

  UPDATE public.orders
  SET payment_status = 'paid'::public.payment_status,
      paid_at = pg_catalog.now(),
      order_status = 'processing'::public.order_status
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  UPDATE public.custom_requests
  SET status = 'in_progress'::public.custom_request_status
  WHERE id = v_order.custom_request_id;

  RETURN v_order;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 7 (Kategori B — Administratif):
-- `public.rpc_server_provision_custom_invitation`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_provision_custom_invitation(
  p_admin_id uuid,
  p_order_id uuid,
  p_template_id uuid,
  p_template_version_id uuid,
  p_initial_slug text
)
RETURNS public.invitations
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order public.orders;
  v_template record;
  v_entitlements jsonb;
  v_key_count integer;
  v_unknown_key_count integer;
  v_max_photos_num numeric;
  v_duration_num numeric;
  v_duration_days integer;
  v_normalized_entitlements jsonb;
  v_invitation public.invitations;
BEGIN
  IF p_admin_id IS NULL OR NOT private.user_is_admin(p_admin_id) THEN
    RAISE EXCEPTION 'Admin authorization required';
  END IF;

  IF p_order_id IS NULL
     OR p_template_id IS NULL
     OR p_template_version_id IS NULL
  THEN
    RAISE EXCEPTION 'Order ID, template ID, and template version ID are required';
  END IF;

  SELECT o.*
  INTO v_order
  FROM public.orders AS o
  WHERE o.id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Prasyarat 1-3: custom order, paid, processing.
  IF v_order.order_type <> 'custom'::public.order_type
     OR v_order.payment_status <> 'paid'::public.payment_status
     OR v_order.order_status <> 'processing'::public.order_status
  THEN
    RAISE EXCEPTION
      'Order % must be a paid custom order in processing state (got type=%, payment=%, order=%)',
      p_order_id,
      v_order.order_type,
      v_order.payment_status,
      v_order.order_status;
  END IF;

  -- Prasyarat 4: belum ada invitation untuk order ini.
  IF EXISTS (
    SELECT 1
    FROM public.invitations AS i
    WHERE i.order_id = p_order_id
  ) THEN
    RAISE EXCEPTION 'Invitation already provisioned for custom order %', p_order_id;
  END IF;

  -- Prasyarat 5 & 6: pasangan composite template+versi valid, published, dan
  -- `visibility = 'custom_exclusive'`.
  SELECT
    t.category_id,
    tv.content_schema_version
  INTO v_template
  FROM public.templates AS t
  INNER JOIN public.template_versions AS tv
    ON tv.template_id = t.id
   AND tv.id = p_template_version_id
  WHERE t.id = p_template_id
    AND t.status = 'published'::public.template_status
    AND t.visibility = 'custom_exclusive'::public.template_visibility
    AND tv.is_published = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Published custom_exclusive template version not found for (%, %)',
      p_template_id,
      p_template_version_id;
  END IF;

  -- Ambil entitlements resmi dari `order_items.product_snapshot -> 'entitlements'`.
  SELECT oi.product_snapshot -> 'entitlements'
  INTO v_entitlements
  FROM public.order_items AS oi
  WHERE oi.order_id = p_order_id
    AND oi.item_type = 'custom_design'::public.order_item_type;

  IF NOT FOUND
     OR v_entitlements IS NULL
     OR pg_catalog.jsonb_typeof(v_entitlements) <> 'object'
  THEN
    RAISE EXCEPTION 'Custom order entitlements snapshot is missing or invalid';
  END IF;

  SELECT
    pg_catalog.count(*)::integer,
    pg_catalog.count(*) FILTER (
      WHERE k.key NOT IN (
        'max_gallery_photos',
        'allows_background_music',
        'includes_admin_input',
        'active_duration_days'
      )
    )::integer
  INTO v_key_count, v_unknown_key_count
  FROM pg_catalog.jsonb_object_keys(v_entitlements) AS k(key);

  IF v_key_count <> 4 OR v_unknown_key_count > 0 THEN
    RAISE EXCEPTION 'Custom order entitlements must contain exactly the 4 whitelisted keys';
  END IF;

  IF pg_catalog.jsonb_typeof(v_entitlements -> 'max_gallery_photos') <> 'number' THEN
    RAISE EXCEPTION 'max_gallery_photos must be an integer between 0 and 100';
  END IF;

  v_max_photos_num := (v_entitlements ->> 'max_gallery_photos')::numeric;
  IF pg_catalog.floor(v_max_photos_num) <> v_max_photos_num
     OR v_max_photos_num < 0
     OR v_max_photos_num > 100
  THEN
    RAISE EXCEPTION 'max_gallery_photos must be an integer between 0 and 100';
  END IF;

  IF pg_catalog.jsonb_typeof(v_entitlements -> 'allows_background_music') <> 'boolean'
     OR pg_catalog.jsonb_typeof(v_entitlements -> 'includes_admin_input') <> 'boolean'
  THEN
    RAISE EXCEPTION 'allows_background_music and includes_admin_input must be booleans';
  END IF;

  IF pg_catalog.jsonb_typeof(v_entitlements -> 'active_duration_days') = 'null' THEN
    v_duration_days := NULL;
  ELSIF pg_catalog.jsonb_typeof(v_entitlements -> 'active_duration_days') = 'number' THEN
    v_duration_num := (v_entitlements ->> 'active_duration_days')::numeric;
    IF pg_catalog.floor(v_duration_num) <> v_duration_num
       OR v_duration_num < 1
       OR v_duration_num > 3650
    THEN
      RAISE EXCEPTION 'active_duration_days must be NULL or an integer between 1 and 3650';
    END IF;
    v_duration_days := v_duration_num::integer;
  ELSE
    RAISE EXCEPTION 'active_duration_days must be NULL or an integer between 1 and 3650';
  END IF;

  v_normalized_entitlements := pg_catalog.jsonb_build_object(
    'max_gallery_photos', v_max_photos_num::integer,
    'allows_background_music', (v_entitlements ->> 'allows_background_music')::boolean,
    'includes_admin_input', (v_entitlements ->> 'includes_admin_input')::boolean,
    'active_duration_days', v_duration_days
  );

  -- Transaction-local control-flow marker (defense-in-depth pelengkap REVOKE INSERT).
  PERFORM pg_catalog.set_config('app.invitation_insert_via_rpc', 'true', true);

  INSERT INTO public.invitations (
    slug,
    order_id,
    owner_id,
    category_id,
    template_id,
    template_version_id,
    package_entitlements,
    title,
    event_date,
    status,
    last_edited_by
  )
  VALUES (
    p_initial_slug,
    p_order_id,
    v_order.user_id,
    v_template.category_id,
    p_template_id,
    p_template_version_id,
    v_normalized_entitlements,
    v_order.event_title,
    v_order.event_date,
    'ready'::public.invitation_status,
    p_admin_id
  )
  RETURNING * INTO v_invitation;

  PERFORM pg_catalog.set_config('app.invitation_insert_via_rpc', '', true);

  INSERT INTO public.invitation_contents (
    invitation_id,
    schema_version,
    content,
    theme_overrides,
    seo_meta,
    updated_by
  )
  VALUES (
    v_invitation.id,
    v_template.content_schema_version,
    '{}'::jsonb,
    '{}'::jsonb,
    '{}'::jsonb,
    p_admin_id
  );

  UPDATE public.orders
  SET order_status = 'completed'::public.order_status
  WHERE id = p_order_id;

  UPDATE public.custom_requests
  SET status = 'completed'::public.custom_request_status
  WHERE id = v_order.custom_request_id;

  RETURN v_invitation;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 8 (Kategori B — Administratif): `public.rpc_server_refund_order`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_refund_order(
  p_admin_id uuid,
  p_order_id uuid,
  p_refund_reason text
)
RETURNS public.orders
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_reason text;
  v_order public.orders;
BEGIN
  IF p_admin_id IS NULL OR NOT private.user_is_admin(p_admin_id) THEN
    RAISE EXCEPTION 'Admin authorization required';
  END IF;

  IF p_order_id IS NULL THEN
    RAISE EXCEPTION 'Order ID is required';
  END IF;

  v_reason := pg_catalog.btrim(COALESCE(p_refund_reason, ''));
  IF pg_catalog.char_length(v_reason) < 5 THEN
    RAISE EXCEPTION 'Refund reason must be at least 5 characters';
  END IF;

  SELECT o.*
  INTO v_order
  FROM public.orders AS o
  WHERE o.id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  IF v_order.payment_status <> 'paid'::public.payment_status
     OR v_order.order_status NOT IN (
       'processing'::public.order_status,
       'completed'::public.order_status
     )
  THEN
    RAISE EXCEPTION
      'Only paid orders in processing or completed state may be refunded (got order_status=%, payment_status=%)',
      v_order.order_status,
      v_order.payment_status;
  END IF;

  -- Transaction-local control-flow markers (defense-in-depth).
  PERFORM pg_catalog.set_config('app.refund_via_rpc', 'true', true);
  PERFORM pg_catalog.set_config('app.status_via_rpc', 'true', true);

  UPDATE public.orders
  SET payment_status = 'refunded'::public.payment_status,
      order_status = 'cancelled'::public.order_status,
      refunded_at = pg_catalog.now(),
      refunded_by = p_admin_id,
      refund_reason = v_reason
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  -- Arsipkan undangan terkait secara atomik (aman bila 0 baris pada order `processing`).
  UPDATE public.invitations
  SET status = 'archived'::public.invitation_status,
      last_edited_by = p_admin_id
  WHERE order_id = p_order_id
    AND status <> 'archived'::public.invitation_status;

  PERFORM pg_catalog.set_config('app.refund_via_rpc', '', true);
  PERFORM pg_catalog.set_config('app.status_via_rpc', '', true);

  -- Untuk custom order, tandai custom_requests = cancelled tanpa menghapus `converted_at`.
  IF v_order.order_type = 'custom'::public.order_type
     AND v_order.custom_request_id IS NOT NULL
  THEN
    UPDATE public.custom_requests
    SET status = 'cancelled'::public.custom_request_status
    WHERE id = v_order.custom_request_id;
  END IF;

  RETURN v_order;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 9 (Kategori A/B — Owner atau Admin): `public.rpc_server_publish_invitation`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_publish_invitation(
  p_actor_id uuid,
  p_invitation_id uuid
)
RETURNS public.invitations
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inv public.invitations;
  v_is_admin boolean;
  v_published_at timestamptz;
  v_expires_at timestamptz;
  v_duration_num numeric;
BEGIN
  IF p_actor_id IS NULL THEN
    RAISE EXCEPTION 'Actor ID is required';
  END IF;

  IF p_invitation_id IS NULL THEN
    RAISE EXCEPTION 'Invitation ID is required';
  END IF;

  SELECT i.*
  INTO v_inv
  FROM public.invitations AS i
  WHERE i.id = p_invitation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found: %', p_invitation_id;
  END IF;

  v_is_admin := private.user_is_admin(p_actor_id);

  IF v_inv.owner_id <> p_actor_id AND NOT v_is_admin THEN
    RAISE EXCEPTION 'Forbidden: actor is neither invitation owner nor admin';
  END IF;

  IF v_inv.status NOT IN (
    'draft'::public.invitation_status,
    'ready'::public.invitation_status
  ) THEN
    RAISE EXCEPTION 'Invitation in status % cannot be published', v_inv.status;
  END IF;

  IF v_inv.order_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1
      FROM public.orders AS o
      WHERE o.id = v_inv.order_id
        AND o.user_id = v_inv.owner_id
        AND o.payment_status = 'paid'::public.payment_status
    ) THEN
      RAISE EXCEPTION 'Order-linked invitation requires a paid order owned by invitation owner';
    END IF;
  ELSE
    -- Undangan internal/showcase (`order_id IS NULL`) hanya boleh dipublikasikan oleh admin.
    IF NOT v_is_admin THEN
      RAISE EXCEPTION 'Forbidden: only admin may publish internal invitations without an order';
    END IF;
  END IF;

  v_published_at := pg_catalog.now();

  IF v_inv.expires_at IS NOT NULL THEN
    v_expires_at := v_inv.expires_at;
  ELSIF pg_catalog.jsonb_typeof(v_inv.package_entitlements -> 'active_duration_days') = 'number' THEN
    v_duration_num := (v_inv.package_entitlements ->> 'active_duration_days')::numeric;
    IF pg_catalog.floor(v_duration_num) = v_duration_num
       AND v_duration_num >= 1
       AND v_duration_num <= 3650
    THEN
      v_expires_at := v_published_at + pg_catalog.make_interval(days => v_duration_num::integer);
    ELSE
      RAISE EXCEPTION 'Invalid active_duration_days entitlement on invitation %', p_invitation_id;
    END IF;
  ELSE
    v_expires_at := NULL;
  END IF;

  PERFORM pg_catalog.set_config('app.status_via_rpc', 'true', true);

  UPDATE public.invitations
  SET status = 'published'::public.invitation_status,
      published_at = v_published_at,
      expires_at = v_expires_at,
      last_edited_by = p_actor_id
  WHERE id = p_invitation_id
  RETURNING * INTO v_inv;

  PERFORM pg_catalog.set_config('app.status_via_rpc', '', true);

  RETURN v_inv;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 10 (Kategori A/B — Owner atau Admin): `public.rpc_server_archive_invitation`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_archive_invitation(
  p_actor_id uuid,
  p_invitation_id uuid
)
RETURNS public.invitations
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_inv public.invitations;
BEGIN
  IF p_actor_id IS NULL THEN
    RAISE EXCEPTION 'Actor ID is required';
  END IF;

  IF p_invitation_id IS NULL THEN
    RAISE EXCEPTION 'Invitation ID is required';
  END IF;

  SELECT i.*
  INTO v_inv
  FROM public.invitations AS i
  WHERE i.id = p_invitation_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found: %', p_invitation_id;
  END IF;

  IF v_inv.owner_id <> p_actor_id AND NOT private.user_is_admin(p_actor_id) THEN
    RAISE EXCEPTION 'Forbidden: actor is neither invitation owner nor admin';
  END IF;

  IF v_inv.status NOT IN (
    'draft'::public.invitation_status,
    'ready'::public.invitation_status,
    'published'::public.invitation_status
  ) THEN
    RAISE EXCEPTION 'Invitation in status % cannot be archived', v_inv.status;
  END IF;

  PERFORM pg_catalog.set_config('app.status_via_rpc', 'true', true);

  UPDATE public.invitations
  SET status = 'archived'::public.invitation_status,
      last_edited_by = p_actor_id
  WHERE id = p_invitation_id
  RETURNING * INTO v_inv;

  PERFORM pg_catalog.set_config('app.status_via_rpc', '', true);

  RETURN v_inv;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 11 (Kategori C — Worker): `public.rpc_server_dequeue_r2_cleanup`
-- ----------------------------------------------------------------------------
-- Tidak menerima `p_actor_id` / `p_admin_id`; mengembalikan 5 kolom minimal
-- lewat `RETURNS TABLE` tanpa bergantung pada composite tabel `private`.
CREATE FUNCTION public.rpc_server_dequeue_r2_cleanup(
  p_limit integer
)
RETURNS TABLE (
  id uuid,
  r2_bucket text,
  r2_object_key text,
  lease_token uuid,
  attempts smallint
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_lease_token uuid;
BEGIN
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 100 THEN
    RAISE EXCEPTION 'p_limit must be between 1 and 100';
  END IF;

  v_lease_token := pg_catalog.gen_random_uuid();

  RETURN QUERY
  WITH eligible AS (
    SELECT q.id
    FROM private.r2_cleanup_queue AS q
    WHERE q.attempts < 10
      AND q.next_retry_at <= pg_catalog.now()
    ORDER BY q.created_at ASC
    LIMIT p_limit
    FOR UPDATE SKIP LOCKED
  )
  UPDATE private.r2_cleanup_queue AS q
  SET lease_token = v_lease_token,
      next_retry_at = pg_catalog.now() + interval '5 minutes'
  FROM eligible
  WHERE q.id = eligible.id
  RETURNING
    q.id,
    q.r2_bucket,
    q.r2_object_key,
    q.lease_token,
    q.attempts;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 12 (Kategori C — Worker): `public.rpc_server_ack_r2_cleanup`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_ack_r2_cleanup(
  p_lease_token uuid,
  p_ids uuid[]
)
RETURNS integer
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_deleted integer;
BEGIN
  IF p_lease_token IS NULL THEN
    RAISE EXCEPTION 'p_lease_token is required';
  END IF;

  IF p_ids IS NULL OR COALESCE(pg_catalog.array_length(p_ids, 1), 0) = 0 THEN
    RAISE EXCEPTION 'p_ids must be a non-empty uuid array';
  END IF;

  DELETE FROM private.r2_cleanup_queue AS q
  WHERE q.id = ANY (p_ids)
    AND q.lease_token = p_lease_token;

  GET DIAGNOSTICS v_deleted = ROW_COUNT;
  RETURN v_deleted;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 13 (Kategori C — Worker): `public.rpc_server_fail_r2_cleanup`
-- ----------------------------------------------------------------------------
CREATE FUNCTION public.rpc_server_fail_r2_cleanup(
  p_lease_token uuid,
  p_id uuid,
  p_error text
)
RETURNS void
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_error text;
BEGIN
  IF p_lease_token IS NULL THEN
    RAISE EXCEPTION 'p_lease_token is required';
  END IF;

  IF p_id IS NULL THEN
    RAISE EXCEPTION 'p_id is required';
  END IF;

  v_error := pg_catalog.left(
    COALESCE(NULLIF(pg_catalog.btrim(p_error), ''), 'Unknown R2 cleanup error'),
    500
  );

  UPDATE private.r2_cleanup_queue AS q
  SET attempts = q.attempts + 1,
      last_error = v_error,
      lease_token = NULL,
      next_retry_at = pg_catalog.now()
        + (
          interval '5 minutes'
          * pg_catalog.power(2::double precision, LEAST(q.attempts + 1, 6)::double precision)
        )
  WHERE q.id = p_id
    AND q.lease_token = p_lease_token;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cleanup queue item % not found or lease_token mismatch', p_id;
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 14 (Kategori D — Public Loader):
-- `public.rpc_server_get_public_invitation_by_slug`
-- ----------------------------------------------------------------------------
-- Read-only public loader untuk `/{slug}` (mendukung template `catalog` dan
-- `custom_exclusive`) dengan allowlist kolom render minimal tanpa membocorkan
-- `owner_id`, `order_id`, `package_entitlements`, `last_edited_by`,
-- `updated_by`, `demo_payload`, atau metadata katalog template custom.
CREATE FUNCTION public.rpc_server_get_public_invitation_by_slug(
  p_slug text
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_slug text;
  v_result jsonb;
BEGIN
  v_slug := pg_catalog.lower(pg_catalog.btrim(COALESCE(p_slug, '')));

  IF pg_catalog.char_length(v_slug) NOT BETWEEN 3 AND 60
     OR v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'
  THEN
    RETURN NULL;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.reserved_slugs AS rs
    WHERE rs.slug = v_slug
  ) THEN
    RETURN NULL;
  END IF;

  SELECT pg_catalog.jsonb_build_object(
    'invitation', pg_catalog.jsonb_build_object(
      'id', i.id,
      'slug', i.slug,
      'title', i.title,
      'event_date', i.event_date,
      'is_rsvp_enabled', i.is_rsvp_enabled,
      'is_wishes_enabled', i.is_wishes_enabled,
      'published_at', i.published_at,
      'expires_at', i.expires_at
    ),
    'category', pg_catalog.jsonb_build_object(
      'slug', c.slug,
      'label', c.label
    ),
    'template', pg_catalog.jsonb_build_object(
      'engine_key', tv.engine_key,
      'content_schema_version', tv.content_schema_version,
      'theme_config', tv.theme_config
    ),
    'content', pg_catalog.jsonb_build_object(
      'schema_version', ic.schema_version,
      'content', ic.content,
      'theme_overrides', ic.theme_overrides,
      'seo_meta', ic.seo_meta,
      'updated_at', ic.updated_at
    )
  )
  INTO v_result
  FROM public.invitations AS i
  INNER JOIN public.categories AS c
    ON c.id = i.category_id
  INNER JOIN public.template_versions AS tv
    ON tv.template_id = i.template_id
   AND tv.id = i.template_version_id
  INNER JOIN public.invitation_contents AS ic
    ON ic.invitation_id = i.id
  WHERE i.slug = v_slug
    AND i.status = 'published'::public.invitation_status
    AND (i.expires_at IS NULL OR i.expires_at > pg_catalog.now())
    AND tv.is_published = true;

  RETURN v_result;
END;
$$;

-- ----------------------------------------------------------------------------
-- RPC 15 (Kategori B — Administratif):
-- `public.rpc_server_create_internal_invitation`
-- ----------------------------------------------------------------------------
-- Khusus pembuatan undangan internal / showcase (`order_id IS NULL`),
-- mengunci `order_id := NULL` dan `owner_id := p_admin_id`.
CREATE FUNCTION public.rpc_server_create_internal_invitation(
  p_admin_id uuid,
  p_category_id uuid,
  p_template_id uuid,
  p_template_version_id uuid,
  p_initial_slug text,
  p_title text,
  p_event_date date,
  p_initial_status public.invitation_status,
  p_initial_content jsonb
)
RETURNS public.invitations
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_title text;
  v_content jsonb;
  v_content_schema_version integer;
  v_invitation public.invitations;
BEGIN
  IF p_admin_id IS NULL OR NOT private.user_is_admin(p_admin_id) THEN
    RAISE EXCEPTION 'Admin authorization required';
  END IF;

  IF p_category_id IS NULL
     OR p_template_id IS NULL
     OR p_template_version_id IS NULL
  THEN
    RAISE EXCEPTION 'Category ID, template ID, and template version ID are required';
  END IF;

  IF p_initial_status IS NULL
     OR p_initial_status NOT IN (
       'draft'::public.invitation_status,
       'ready'::public.invitation_status
     )
  THEN
    RAISE EXCEPTION 'Internal invitation initial status must be draft or ready';
  END IF;

  v_title := pg_catalog.btrim(COALESCE(p_title, ''));
  IF pg_catalog.char_length(v_title) < 3 THEN
    RAISE EXCEPTION 'Invitation title must be at least 3 characters';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.categories AS c
    WHERE c.id = p_category_id
      AND c.is_active = true
  ) THEN
    RAISE EXCEPTION 'Active category not found: %', p_category_id;
  END IF;

  SELECT tv.content_schema_version
  INTO v_content_schema_version
  FROM public.templates AS t
  INNER JOIN public.template_versions AS tv
    ON tv.template_id = t.id
   AND tv.id = p_template_version_id
  WHERE t.id = p_template_id
    AND t.category_id = p_category_id
    AND t.status = 'published'::public.template_status
    AND tv.is_published = true;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Published template version not found for template %, version %, and category %',
      p_template_id,
      p_template_version_id,
      p_category_id;
  END IF;

  v_content := COALESCE(p_initial_content, '{}'::jsonb);
  IF pg_catalog.jsonb_typeof(v_content) <> 'object' THEN
    RAISE EXCEPTION 'p_initial_content must be a JSON object';
  END IF;

  IF pg_catalog.octet_length(v_content::text) > 262144 THEN
    RAISE EXCEPTION 'p_initial_content exceeds maximum size of 262144 bytes';
  END IF;

  -- Transaction-local control-flow marker (defense-in-depth pelengkap REVOKE INSERT).
  PERFORM pg_catalog.set_config('app.invitation_insert_via_rpc', 'true', true);

  INSERT INTO public.invitations (
    slug,
    order_id,
    owner_id,
    category_id,
    template_id,
    template_version_id,
    package_entitlements,
    title,
    event_date,
    status,
    last_edited_by
  )
  VALUES (
    p_initial_slug,
    NULL,
    p_admin_id,
    p_category_id,
    p_template_id,
    p_template_version_id,
    '{}'::jsonb,
    v_title,
    p_event_date,
    p_initial_status,
    p_admin_id
  )
  RETURNING * INTO v_invitation;

  PERFORM pg_catalog.set_config('app.invitation_insert_via_rpc', '', true);

  INSERT INTO public.invitation_contents (
    invitation_id,
    schema_version,
    content,
    theme_overrides,
    seo_meta,
    updated_by
  )
  VALUES (
    v_invitation.id,
    v_content_schema_version,
    v_content,
    '{}'::jsonb,
    '{}'::jsonb,
    p_admin_id
  );

  RETURN v_invitation;
END;
$$;

-- ============================================================================
-- BAGIAN 2: ENABLE RLS & EXPLICIT LEAST-PRIVILEGE TABLE / VIEW / SEQUENCE GRANTS
-- ============================================================================
-- Setiap tabel `public` diawali `REVOKE ALL ... FROM PUBLIC, anon, authenticated,
-- service_role` untuk mencabut seluruh privilege bawaan sebelum pemberian
-- `GRANT` eksplisit minimum per role dan per kolom.

-- ----------------------------------------------------------------------------
-- 2.1 `public.profiles`
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.profiles
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id, full_name, email, whatsapp, avatar_url, created_at, updated_at
) ON public.profiles TO authenticated;

GRANT UPDATE (
  full_name, whatsapp, avatar_url
) ON public.profiles TO authenticated;

GRANT SELECT ON public.profiles TO service_role;
GRANT UPDATE (
  full_name, whatsapp, avatar_url
) ON public.profiles TO service_role;

-- ----------------------------------------------------------------------------
-- 2.2 `public.user_roles`
-- ----------------------------------------------------------------------------
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.user_roles
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id, user_id, role, created_at
) ON public.user_roles TO authenticated;

GRANT SELECT, INSERT, DELETE ON public.user_roles TO service_role;

-- ----------------------------------------------------------------------------
-- 2.3 `public.categories`
-- ----------------------------------------------------------------------------
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.categories
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON public.categories TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.categories TO service_role;

-- ----------------------------------------------------------------------------
-- 2.4 `public.service_packages`
-- ----------------------------------------------------------------------------
ALTER TABLE public.service_packages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.service_packages
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON public.service_packages TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.service_packages TO service_role;

-- ----------------------------------------------------------------------------
-- 2.5 `public.templates` (`thumbnail_r2_key` dicabut dari `anon` & `authenticated`)
-- ----------------------------------------------------------------------------
ALTER TABLE public.templates ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.templates
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id,
  category_id,
  slug,
  name,
  style_label,
  tagline,
  description,
  base_price_idr,
  thumbnail_url,
  thumbnail_alt,
  badge_label,
  is_featured,
  is_popular,
  visibility,
  status,
  current_version_id,
  published_at,
  created_at,
  updated_at
) ON public.templates TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.templates TO service_role;

-- ----------------------------------------------------------------------------
-- 2.6 `public.template_versions` (9 kolom publik allowlist untuk `anon`/`authenticated`)
-- ----------------------------------------------------------------------------
ALTER TABLE public.template_versions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.template_versions
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id,
  template_id,
  version_number,
  engine_key,
  content_schema_version,
  theme_config,
  features,
  demo_payload,
  published_at
) ON public.template_versions TO anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.template_versions TO service_role;

-- ----------------------------------------------------------------------------
-- 2.7 `public.reserved_slugs` (hanya kolom `slug` untuk `anon`/`authenticated`)
-- ----------------------------------------------------------------------------
ALTER TABLE public.reserved_slugs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.reserved_slugs
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (slug) ON public.reserved_slugs TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.reserved_slugs TO service_role;

-- ----------------------------------------------------------------------------
-- 2.8 `public.orders` (tanpa `refunded_by` & `admin_notes` bagi `authenticated`)
-- ----------------------------------------------------------------------------
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.orders
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id,
  order_number,
  user_id,
  order_type,
  custom_request_id,
  customer_name,
  customer_whatsapp,
  customer_email,
  event_title,
  event_date,
  currency,
  subtotal_idr,
  total_idr,
  order_status,
  payment_status,
  paid_at,
  refunded_at,
  refund_reason,
  agreed_to_terms_at,
  customer_notes,
  created_at,
  updated_at
) ON public.orders TO authenticated;

GRANT SELECT ON public.orders TO service_role;
GRANT UPDATE (admin_notes) ON public.orders TO service_role;

-- ----------------------------------------------------------------------------
-- 2.9 `public.order_items` (`service_role` hanya `SELECT`)
-- ----------------------------------------------------------------------------
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.order_items
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON public.order_items TO authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 2.10 `public.custom_requests` (tanpa `reviewed_by` & `admin_notes` bagi `authenticated`)
-- ----------------------------------------------------------------------------
ALTER TABLE public.custom_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.custom_requests
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id,
  request_number,
  user_id,
  customer_name,
  whatsapp,
  email,
  category_id,
  event_date,
  design_concept,
  design_reference,
  additional_notes,
  status,
  quoted_price_idr,
  estimated_days,
  quoted_entitlements,
  converted_at,
  created_at,
  updated_at
) ON public.custom_requests TO authenticated;

GRANT SELECT, DELETE ON public.custom_requests TO service_role;
GRANT UPDATE (admin_notes, reviewed_by) ON public.custom_requests TO service_role;

-- ----------------------------------------------------------------------------
-- 2.11 `public.invitations` (NOL `INSERT`/`DELETE` bagi `authenticated` & `service_role`)
-- ----------------------------------------------------------------------------
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.invitations
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id,
  slug,
  category_id,
  template_id,
  template_version_id,
  title,
  event_date,
  status,
  is_rsvp_enabled,
  is_wishes_enabled,
  published_at,
  expires_at
) ON public.invitations TO anon;

GRANT SELECT ON public.invitations TO authenticated;
GRANT UPDATE (
  slug, title, event_date, is_rsvp_enabled, is_wishes_enabled
) ON public.invitations TO authenticated;

GRANT SELECT ON public.invitations TO service_role;
GRANT UPDATE (
  slug,
  title,
  event_date,
  is_rsvp_enabled,
  is_wishes_enabled,
  expires_at,
  last_edited_by
) ON public.invitations TO service_role;

-- ----------------------------------------------------------------------------
-- 2.12 `public.invitation_contents`
-- (`updated_by` dicabut dari `authenticated`; NOL `INSERT`/`DELETE` bagi `service_role`)
-- ----------------------------------------------------------------------------
ALTER TABLE public.invitation_contents ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.invitation_contents
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id,
  invitation_id,
  schema_version,
  content,
  theme_overrides,
  seo_meta,
  updated_at
) ON public.invitation_contents TO anon;

GRANT SELECT (
  id,
  invitation_id,
  schema_version,
  content,
  theme_overrides,
  seo_meta,
  revision_counter,
  created_at,
  updated_at
) ON public.invitation_contents TO authenticated;

GRANT UPDATE (
  content, theme_overrides, seo_meta
) ON public.invitation_contents TO authenticated;

GRANT SELECT ON public.invitation_contents TO service_role;
GRANT UPDATE (
  content, theme_overrides, seo_meta, schema_version, updated_by
) ON public.invitation_contents TO service_role;

-- ----------------------------------------------------------------------------
-- 2.13 `public.invitation_media`
-- (`uploaded_by`, `r2_bucket`, `r2_object_key` dicabut dari `anon` & `authenticated`)
-- ----------------------------------------------------------------------------
ALTER TABLE public.invitation_media ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.invitation_media
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id,
  invitation_id,
  media_type,
  visibility,
  public_url,
  mime_type,
  width,
  height,
  alt_text,
  sort_order
) ON public.invitation_media TO anon;

GRANT SELECT (
  id,
  invitation_id,
  media_type,
  visibility,
  upload_status,
  public_url,
  mime_type,
  file_size_bytes,
  width,
  height,
  alt_text,
  sort_order,
  created_at
) ON public.invitation_media TO authenticated;

GRANT UPDATE (alt_text, sort_order) ON public.invitation_media TO authenticated;
GRANT DELETE ON public.invitation_media TO authenticated;

GRANT SELECT, INSERT, DELETE ON public.invitation_media TO service_role;
GRANT UPDATE (
  upload_status, width, height, alt_text, sort_order
) ON public.invitation_media TO service_role;

-- ----------------------------------------------------------------------------
-- 2.14 `public.invitation_rsvps` (tanpa `ip_hash` bagi `authenticated`; nol `UPDATE`)
-- ----------------------------------------------------------------------------
ALTER TABLE public.invitation_rsvps ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.invitation_rsvps
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id,
  invitation_id,
  guest_name,
  guest_contact,
  attendance_status,
  guest_count,
  private_note,
  created_at
) ON public.invitation_rsvps TO authenticated;

GRANT DELETE ON public.invitation_rsvps TO authenticated;

GRANT SELECT, INSERT, DELETE ON public.invitation_rsvps TO service_role;

-- ----------------------------------------------------------------------------
-- 2.15 `public.invitation_wishes` (tanpa `ip_hash` bagi `anon` & `authenticated`)
-- ----------------------------------------------------------------------------
ALTER TABLE public.invitation_wishes ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.invitation_wishes
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT (
  id,
  invitation_id,
  sender_name,
  relationship,
  message,
  is_approved,
  is_hidden,
  created_at
) ON public.invitation_wishes TO anon, authenticated;

GRANT UPDATE (is_approved, is_hidden) ON public.invitation_wishes TO authenticated;
GRANT DELETE ON public.invitation_wishes TO authenticated;

GRANT SELECT, INSERT, DELETE ON public.invitation_wishes TO service_role;
GRANT UPDATE (is_approved, is_hidden) ON public.invitation_wishes TO service_role;

-- ----------------------------------------------------------------------------
-- 2.16 View `public.public_invitation_wishes` (`security_invoker = true`)
-- ----------------------------------------------------------------------------
REVOKE ALL ON TABLE public.public_invitation_wishes
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT ON public.public_invitation_wishes
  TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 2.17 Objek Internal Schema `private` (Tabel & Sequences — Nol Grant Aplikasi)
-- ----------------------------------------------------------------------------
ALTER TABLE private.r2_cleanup_queue ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE private.r2_cleanup_queue
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON SEQUENCE private.order_number_seq
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON SEQUENCE private.custom_request_number_seq
  FROM PUBLIC, anon, authenticated, service_role;

-- ============================================================================
-- BAGIAN 3: ROW-LEVEL SECURITY POLICIES (15 TABEL `public`)
-- ============================================================================
-- Prinsip wajib:
--   - Policy `TO anon` dipisahkan secara eksplisit dari `TO authenticated`.
--   - Policy `TO anon` hanya boleh memanggil
--     `private.is_invitation_published_and_active(uuid)` (tidak pernah menyebut
--     helper kepemilikan maupun helper internal `private`).
--   - Policy `TO authenticated` murni kepemilikan customer / akses publik yang
--     diizinkan — NOL cabang admin (`private.is_admin()` / `user_is_admin()`).

-- ----------------------------------------------------------------------------
-- 3.1 `public.profiles`
-- ----------------------------------------------------------------------------
CREATE POLICY profiles_authenticated_select_own
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = (SELECT auth.uid()));

CREATE POLICY profiles_authenticated_update_own
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 3.2 `public.user_roles`
-- ----------------------------------------------------------------------------
CREATE POLICY user_roles_authenticated_select_own
  ON public.user_roles
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 3.3 `public.categories`
-- ----------------------------------------------------------------------------
CREATE POLICY categories_anon_select_active
  ON public.categories
  FOR SELECT
  TO anon
  USING (is_active = true);

CREATE POLICY categories_authenticated_select_active
  ON public.categories
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- ----------------------------------------------------------------------------
-- 3.4 `public.service_packages`
-- ----------------------------------------------------------------------------
CREATE POLICY service_packages_anon_select_active
  ON public.service_packages
  FOR SELECT
  TO anon
  USING (is_active = true);

CREATE POLICY service_packages_authenticated_select_active
  ON public.service_packages
  FOR SELECT
  TO authenticated
  USING (is_active = true);

-- ----------------------------------------------------------------------------
-- 3.5 `public.templates`
-- ----------------------------------------------------------------------------
CREATE POLICY templates_anon_select_catalog_published
  ON public.templates
  FOR SELECT
  TO anon
  USING (
    visibility = 'catalog'::public.template_visibility
    AND status = 'published'::public.template_status
  );

CREATE POLICY templates_authenticated_select_catalog_or_owned
  ON public.templates
  FOR SELECT
  TO authenticated
  USING (
    (
      visibility = 'catalog'::public.template_visibility
      AND status = 'published'::public.template_status
    )
    OR EXISTS (
      SELECT 1
      FROM public.invitations AS i
      WHERE i.template_id = templates.id
        AND i.owner_id = (SELECT auth.uid())
    )
  );

-- ----------------------------------------------------------------------------
-- 3.6 `public.template_versions`
-- ----------------------------------------------------------------------------
CREATE POLICY template_versions_anon_select_catalog_published
  ON public.template_versions
  FOR SELECT
  TO anon
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1
      FROM public.templates AS t
      WHERE t.id = template_versions.template_id
        AND t.visibility = 'catalog'::public.template_visibility
        AND t.status = 'published'::public.template_status
    )
  );

CREATE POLICY template_versions_authenticated_select_catalog_or_owned
  ON public.template_versions
  FOR SELECT
  TO authenticated
  USING (
    (
      is_published = true
      AND EXISTS (
        SELECT 1
        FROM public.templates AS t
        WHERE t.id = template_versions.template_id
          AND t.visibility = 'catalog'::public.template_visibility
          AND t.status = 'published'::public.template_status
      )
    )
    OR EXISTS (
      SELECT 1
      FROM public.invitations AS i
      WHERE i.template_id = template_versions.template_id
        AND i.template_version_id = template_versions.id
        AND i.owner_id = (SELECT auth.uid())
    )
  );

-- ----------------------------------------------------------------------------
-- 3.7 `public.reserved_slugs`
-- ----------------------------------------------------------------------------
CREATE POLICY reserved_slugs_anon_select_all
  ON public.reserved_slugs
  FOR SELECT
  TO anon
  USING (true);

CREATE POLICY reserved_slugs_authenticated_select_all
  ON public.reserved_slugs
  FOR SELECT
  TO authenticated
  USING (true);

-- ----------------------------------------------------------------------------
-- 3.8 `public.orders`
-- ----------------------------------------------------------------------------
CREATE POLICY orders_authenticated_select_own
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 3.9 `public.order_items`
-- ----------------------------------------------------------------------------
CREATE POLICY order_items_authenticated_select_own
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.orders AS o
      WHERE o.id = order_items.order_id
        AND o.user_id = (SELECT auth.uid())
    )
  );

-- ----------------------------------------------------------------------------
-- 3.10 `public.custom_requests`
-- ----------------------------------------------------------------------------
CREATE POLICY custom_requests_authenticated_select_own
  ON public.custom_requests
  FOR SELECT
  TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- ----------------------------------------------------------------------------
-- 3.11 `public.invitations`
-- ----------------------------------------------------------------------------
-- Catatan penting: `authenticated` hanya boleh membaca undangan miliknya
-- sendiri (`owner_id = (SELECT auth.uid())`) agar `owner_id`, `order_id`,
-- `package_entitlements`, dan `last_edited_by` milik pengguna lain tidak
-- pernah bocor. Render publik `/{slug}` melewati RPC #14.
CREATE POLICY invitations_anon_select_published_active
  ON public.invitations
  FOR SELECT
  TO anon
  USING (
    status = 'published'::public.invitation_status
    AND (expires_at IS NULL OR expires_at > pg_catalog.now())
  );

CREATE POLICY invitations_authenticated_select_own
  ON public.invitations
  FOR SELECT
  TO authenticated
  USING (owner_id = (SELECT auth.uid()));

CREATE POLICY invitations_authenticated_update_editable_own
  ON public.invitations
  FOR UPDATE
  TO authenticated
  USING (
    owner_id = (SELECT auth.uid())
    AND (
      status IN ('draft'::public.invitation_status, 'ready'::public.invitation_status)
      OR (
        status = 'published'::public.invitation_status
        AND (expires_at IS NULL OR expires_at > pg_catalog.now())
      )
    )
  )
  WITH CHECK (
    owner_id = (SELECT auth.uid())
    AND (
      status IN ('draft'::public.invitation_status, 'ready'::public.invitation_status)
      OR (
        status = 'published'::public.invitation_status
        AND (expires_at IS NULL OR expires_at > pg_catalog.now())
      )
    )
  );

-- ----------------------------------------------------------------------------
-- 3.12 `public.invitation_contents`
-- ----------------------------------------------------------------------------
CREATE POLICY invitation_contents_anon_select_published_active
  ON public.invitation_contents
  FOR SELECT
  TO anon
  USING (private.is_invitation_published_and_active(invitation_id));

CREATE POLICY invitation_contents_authenticated_select_published_or_own
  ON public.invitation_contents
  FOR SELECT
  TO authenticated
  USING (
    private.is_invitation_published_and_active(invitation_id)
    OR private.is_invitation_owner(invitation_id)
  );

CREATE POLICY invitation_contents_authenticated_update_editable_own
  ON public.invitation_contents
  FOR UPDATE
  TO authenticated
  USING (private.is_invitation_editable_by_owner(invitation_id))
  WITH CHECK (private.is_invitation_editable_by_owner(invitation_id));

-- ----------------------------------------------------------------------------
-- 3.13 `public.invitation_media`
-- ----------------------------------------------------------------------------
CREATE POLICY invitation_media_anon_select_public_ready
  ON public.invitation_media
  FOR SELECT
  TO anon
  USING (
    visibility = 'public'::public.media_visibility
    AND upload_status = 'ready'::public.media_upload_status
    AND private.is_invitation_published_and_active(invitation_id)
  );

CREATE POLICY invitation_media_authenticated_select_public_or_own
  ON public.invitation_media
  FOR SELECT
  TO authenticated
  USING (
    (
      visibility = 'public'::public.media_visibility
      AND upload_status = 'ready'::public.media_upload_status
      AND private.is_invitation_published_and_active(invitation_id)
    )
    OR (
      private.is_invitation_owner(invitation_id)
      AND (
        visibility = 'public'::public.media_visibility
        OR private.is_invitation_editable_by_owner(invitation_id)
      )
    )
  );

CREATE POLICY invitation_media_authenticated_update_editable_own
  ON public.invitation_media
  FOR UPDATE
  TO authenticated
  USING (private.is_invitation_editable_by_owner(invitation_id))
  WITH CHECK (private.is_invitation_editable_by_owner(invitation_id));

CREATE POLICY invitation_media_authenticated_delete_editable_own
  ON public.invitation_media
  FOR DELETE
  TO authenticated
  USING (private.is_invitation_editable_by_owner(invitation_id));

-- ----------------------------------------------------------------------------
-- 3.14 `public.invitation_rsvps`
-- ----------------------------------------------------------------------------
CREATE POLICY invitation_rsvps_authenticated_select_own
  ON public.invitation_rsvps
  FOR SELECT
  TO authenticated
  USING (private.is_invitation_owner(invitation_id));

CREATE POLICY invitation_rsvps_authenticated_delete_own
  ON public.invitation_rsvps
  FOR DELETE
  TO authenticated
  USING (private.is_invitation_owner(invitation_id));

-- ----------------------------------------------------------------------------
-- 3.15 `public.invitation_wishes`
-- ----------------------------------------------------------------------------
CREATE POLICY invitation_wishes_anon_select_public_approved
  ON public.invitation_wishes
  FOR SELECT
  TO anon
  USING (
    is_approved = true
    AND is_hidden = false
    AND private.is_invitation_published_and_active(invitation_id)
  );

CREATE POLICY invitation_wishes_authenticated_select_public_or_own
  ON public.invitation_wishes
  FOR SELECT
  TO authenticated
  USING (
    (
      is_approved = true
      AND is_hidden = false
      AND private.is_invitation_published_and_active(invitation_id)
    )
    OR private.is_invitation_owner(invitation_id)
  );

CREATE POLICY invitation_wishes_authenticated_update_own
  ON public.invitation_wishes
  FOR UPDATE
  TO authenticated
  USING (private.is_invitation_owner(invitation_id))
  WITH CHECK (private.is_invitation_owner(invitation_id));

CREATE POLICY invitation_wishes_authenticated_delete_own
  ON public.invitation_wishes
  FOR DELETE
  TO authenticated
  USING (private.is_invitation_owner(invitation_id));

-- ============================================================================
-- BAGIAN 4: REKONSILIASI PRIVILEGE `EXECUTE` SELURUH 33 FUNCTIONS
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 4.1 15 Server-Only RPC Functions (`public.rpc_server_*`) -> `service_role` SAJA
-- ----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.rpc_server_create_template_order(uuid, text, text, text, text, text, text, date, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_create_template_order(uuid, text, text, text, text, text, text, date, text)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_create_custom_request(uuid, text, text, text, text, date, text, text, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_create_custom_request(uuid, text, text, text, text, date, text, text, text)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_quote_custom_request(uuid, uuid, bigint, smallint, jsonb, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_quote_custom_request(uuid, uuid, bigint, smallint, jsonb, text)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_approve_custom_request_and_create_order(uuid, uuid, text, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_approve_custom_request_and_create_order(uuid, uuid, text, text)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_mark_template_order_paid_and_provision(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_mark_template_order_paid_and_provision(uuid, uuid, text)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_mark_custom_order_paid(uuid, uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_mark_custom_order_paid(uuid, uuid)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_provision_custom_invitation(uuid, uuid, uuid, uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_provision_custom_invitation(uuid, uuid, uuid, uuid, text)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_refund_order(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_refund_order(uuid, uuid, text)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_publish_invitation(uuid, uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_publish_invitation(uuid, uuid)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_archive_invitation(uuid, uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_archive_invitation(uuid, uuid)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_dequeue_r2_cleanup(integer)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_dequeue_r2_cleanup(integer)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_ack_r2_cleanup(uuid, uuid[])
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_ack_r2_cleanup(uuid, uuid[])
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_fail_r2_cleanup(uuid, uuid, text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_fail_r2_cleanup(uuid, uuid, text)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_get_public_invitation_by_slug(text)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_get_public_invitation_by_slug(text)
  TO service_role;

REVOKE ALL ON FUNCTION public.rpc_server_create_internal_invitation(uuid, uuid, uuid, uuid, text, text, date, public.invitation_status, jsonb)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rpc_server_create_internal_invitation(uuid, uuid, uuid, uuid, text, text, date, public.invitation_status, jsonb)
  TO service_role;

-- ----------------------------------------------------------------------------
-- 4.2 5 Helper Functions (`private.*`) — Whitelist Ketat
-- ----------------------------------------------------------------------------
-- 1) Dibutuhkan oleh RLS `anon`/`authenticated` dan view `public.public_invitation_wishes`
--    (`security_invoker = true`) untuk `anon`, `authenticated`, serta `service_role`.
REVOKE ALL ON FUNCTION private.is_invitation_published_and_active(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_invitation_published_and_active(uuid)
  TO anon, authenticated, service_role;

-- 2) Hanya untuk RLS `authenticated` (terikat `auth.uid()`).
REVOKE ALL ON FUNCTION private.is_invitation_owner(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_invitation_owner(uuid)
  TO authenticated;

-- 3) Hanya untuk RLS `authenticated` (terikat `auth.uid()` & expiry-aware).
REVOKE ALL ON FUNCTION private.is_invitation_editable_by_owner(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION private.is_invitation_editable_by_owner(uuid)
  TO authenticated;

-- 4) Helper internal owner `postgres` saja (dipanggil di dalam RPC `SECURITY DEFINER`).
REVOKE ALL ON FUNCTION private.user_is_admin(uuid)
  FROM PUBLIC, anon, authenticated, service_role;

-- 5) Helper internal owner `postgres` saja (dipanggil di dalam RPC `SECURITY DEFINER`).
REVOKE ALL ON FUNCTION private.generate_business_code(text)
  FROM PUBLIC, anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- 4.3 13 Trigger Functions — Nol `EXECUTE` untuk Role Aplikasi
-- ----------------------------------------------------------------------------
-- PostgreSQL mengeksekusi trigger function secara otomatis oleh sistem tanpa
-- memerlukan privilege `EXECUTE` pada pemanggil DML, sehingga seluruh 13
-- trigger function dicabut total dari `PUBLIC`, `anon`, `authenticated`, dan
-- `service_role`.
REVOKE ALL ON FUNCTION public.set_updated_at()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.handle_new_user()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.sync_profile_email()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.guard_template_version_immutability()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.verify_order_items_completeness()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.guard_order_immutability()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.guard_order_items_immutability()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.validate_invitation_slug()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.guard_invitation_status_transition()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.bump_content_revision()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.queue_r2_cleanup_on_media_delete()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.guard_rsvp_insert()
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION private.guard_wish_insert()
  FROM PUBLIC, anon, authenticated, service_role;
