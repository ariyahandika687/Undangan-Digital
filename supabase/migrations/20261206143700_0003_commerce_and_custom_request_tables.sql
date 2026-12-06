-- ============================================================================
-- Migration 0003: Commerce & Custom Request Tables (Tahap 6B)
-- ============================================================================
-- Sumber kebenaran : Tahap 6A — Arsitektur Database Final
--                    (Final Consistency Patched — Ready for Tahap 6B)
-- Prasyarat        :
--   - Migration 0001 (`20261206135100_0001_schemas_extensions_enums.sql`)
--   - Migration 0002 (`20261206142800_0002_core_tables_and_identity_foundation.sql`)
--
-- Ruang lingkup (3 tabel pada schema `public`):
--   1. `public.custom_requests`
--   2. `public.orders`
--   3. `public.order_items`
--
-- Catatan arsitektur:
--   - Urutan pembuatan mengikuti graf dependensi: `custom_requests` -> `orders`
--     -> `order_items` (tanpa relasi sirkular).
--   - `orders.custom_request_id` menggunakan `UNIQUE` + `ON DELETE RESTRICT`
--     agar satu permintaan custom hanya dapat dikonversi menjadi paling banyak
--     satu order dan tidak dapat dihapus bila sudah terikat order.
--   - `order_items` mereferensikan `public.template_versions (template_id, id)`
--     melalui composite FK `ON DELETE RESTRICT` untuk mencegah ketidaksinkronan
--     antara template dan versinya.
--   - Belum ada sequence bisnis, function, RPC, trigger validasi cardinality /
--     immutability, RLS policy, GRANT, maupun seed data pada migration ini.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. `public.custom_requests` (Permintaan Desain Custom & Penawaran Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE public.custom_requests (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  request_number text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE RESTRICT,
  customer_name text NOT NULL,
  whatsapp text NOT NULL,
  email text NULL,
  category_id uuid NOT NULL REFERENCES public.categories (id) ON DELETE RESTRICT,
  event_date date NULL,
  design_concept text NOT NULL,
  design_reference text NULL,
  additional_notes text NULL,
  status public.custom_request_status NOT NULL DEFAULT 'submitted',
  quoted_price_idr bigint NULL,
  estimated_days smallint NULL,
  quoted_entitlements jsonb NULL,
  reviewed_by uuid NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  admin_notes text NULL,
  converted_at timestamptz NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT uq_custom_requests_request_number
    UNIQUE (request_number),
  CONSTRAINT chk_custom_req_customer_name_len
    CHECK (char_length(btrim(customer_name)) >= 2),
  CONSTRAINT chk_custom_req_whatsapp_digits
    CHECK (whatsapp ~ '^[0-9]{10,15}$'),
  CONSTRAINT chk_custom_req_design_concept_len
    CHECK (char_length(btrim(design_concept)) >= 15),
  CONSTRAINT chk_custom_req_quoted_price_nonneg
    CHECK (quoted_price_idr IS NULL OR quoted_price_idr >= 0),
  CONSTRAINT chk_custom_req_estimated_days_pos
    CHECK (estimated_days IS NULL OR estimated_days > 0),
  CONSTRAINT chk_custom_req_entitlements_obj
    CHECK (quoted_entitlements IS NULL OR jsonb_typeof(quoted_entitlements) = 'object'),
  -- Penawaran wajib lengkap (harga, estimasi hari, dan hak paket resmi) saat
  -- status memasuki tahap quoted ke atas.
  CONSTRAINT chk_custom_req_quote
    CHECK (
      status NOT IN ('quoted', 'approved', 'in_progress', 'completed')
      OR (
        quoted_price_idr IS NOT NULL
        AND estimated_days IS NOT NULL
        AND quoted_entitlements IS NOT NULL
      )
    ),
  -- Mengizinkan `cancelled` dengan `converted_at IS NULL` (batal sebelum
  -- konversi) maupun `converted_at IS NOT NULL` (batal akibat refund setelah
  -- pernah dikonversi menjadi order).
  CONSTRAINT chk_custom_req_converted
    CHECK (
      (status IN ('approved', 'in_progress', 'completed') AND converted_at IS NOT NULL)
      OR (status IN ('submitted', 'in_review', 'quoted', 'rejected') AND converted_at IS NULL)
      OR (status = 'cancelled')
    )
);

CREATE INDEX idx_custom_requests_user_created
  ON public.custom_requests (user_id, created_at DESC);

CREATE INDEX idx_custom_requests_status_created
  ON public.custom_requests (status, created_at DESC);

-- ----------------------------------------------------------------------------
-- 2. `public.orders` (Header Transaksi Template Order & Custom Order)
-- ----------------------------------------------------------------------------
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  order_number text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE RESTRICT,
  order_type public.order_type NOT NULL,
  custom_request_id uuid NULL REFERENCES public.custom_requests (id) ON DELETE RESTRICT,
  customer_name text NOT NULL,
  customer_whatsapp text NOT NULL,
  customer_email text NULL,
  event_title text NOT NULL,
  event_date date NULL,
  currency char(3) NOT NULL DEFAULT 'IDR',
  subtotal_idr bigint NOT NULL,
  total_idr bigint NOT NULL,
  order_status public.order_status NOT NULL DEFAULT 'pending',
  payment_status public.payment_status NOT NULL DEFAULT 'unpaid',
  paid_at timestamptz NULL,
  refunded_at timestamptz NULL,
  refunded_by uuid NULL REFERENCES auth.users (id) ON DELETE SET NULL,
  refund_reason text NULL,
  agreed_to_terms_at timestamptz NOT NULL,
  customer_notes text NULL,
  admin_notes text NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),
  updated_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  CONSTRAINT uq_orders_order_number
    UNIQUE (order_number),
  CONSTRAINT uq_orders_custom_request_id
    UNIQUE (custom_request_id),
  CONSTRAINT chk_orders_event_title_len
    CHECK (char_length(btrim(event_title)) >= 3),
  CONSTRAINT chk_orders_currency_idr
    CHECK (currency = 'IDR'),
  CONSTRAINT chk_orders_subtotal_nonneg
    CHECK (subtotal_idr >= 0),
  CONSTRAINT chk_orders_total_eq_subtotal
    CHECK (total_idr = subtotal_idr),
  -- Order custom wajib menunjuk ke `custom_requests`; order template wajib NULL.
  CONSTRAINT chk_orders_custom_link
    CHECK (
      (order_type = 'custom' AND custom_request_id IS NOT NULL)
      OR (order_type = 'template' AND custom_request_id IS NULL)
    ),
  -- `paid_at` wajib terisi bila pembayaran sudah `paid` atau `refunded`, dan
  -- wajib NULL pada status pembayaran lainnya.
  CONSTRAINT chk_orders_paid_ts
    CHECK (
      (payment_status IN ('paid', 'refunded') AND paid_at IS NOT NULL)
      OR (payment_status NOT IN ('paid', 'refunded') AND paid_at IS NULL)
    ),
  -- Konsistensi metadata refund (`refunded_by` tetap boleh NULL bila akun admin
  -- terhapus melalui `ON DELETE SET NULL`).
  CONSTRAINT chk_orders_refund_valid
    CHECK (
      (
        payment_status = 'refunded'
        AND refunded_at IS NOT NULL
        AND paid_at IS NOT NULL
        AND refunded_at >= paid_at
        AND refund_reason IS NOT NULL
        AND char_length(btrim(refund_reason)) >= 5
      )
      OR (
        payment_status <> 'refunded'
        AND refunded_at IS NULL
        AND refunded_by IS NULL
        AND refund_reason IS NULL
      )
    ),
  -- Matriks kombinasi sah `order_status x payment_status` sesuai Tahap 6A.
  CONSTRAINT chk_orders_status_pair
    CHECK (
      (order_status = 'pending' AND payment_status = 'unpaid')
      OR (order_status = 'awaiting_payment' AND payment_status IN ('unpaid', 'pending', 'failed'))
      OR (order_status = 'processing' AND payment_status = 'paid')
      OR (order_status = 'completed' AND payment_status = 'paid')
      OR (order_status = 'cancelled' AND payment_status IN ('unpaid', 'failed', 'expired', 'refunded'))
      OR (order_status = 'expired' AND payment_status = 'expired')
    )
);

CREATE INDEX idx_orders_user_created
  ON public.orders (user_id, created_at DESC);

CREATE INDEX idx_orders_status_payment_created
  ON public.orders (order_status, payment_status, created_at DESC);

-- ----------------------------------------------------------------------------
-- 3. `public.order_items` (Item Snapshot Order — Template / Package / Custom)
-- ----------------------------------------------------------------------------
-- Kelengkapan jumlah item per `order_type` (template = 2 item, custom = 1 item)
-- dan kesamaan `SUM(line_total_idr) = orders.subtotal_idr` ditegakkan oleh
-- deferred constraint trigger pada migration trigger tersendiri.
CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT pg_catalog.gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders (id) ON DELETE RESTRICT,
  item_type public.order_item_type NOT NULL,
  template_id uuid NULL,
  template_version_id uuid NULL,
  service_package_id uuid NULL REFERENCES public.service_packages (id) ON DELETE RESTRICT,
  item_name text NOT NULL,
  quantity integer NOT NULL DEFAULT 1,
  unit_price_idr bigint NOT NULL,
  line_total_idr bigint NOT NULL,
  product_snapshot jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT pg_catalog.now(),

  -- Composite FK ke `public.template_versions (template_id, id)` (MATCH SIMPLE:
  -- diizinkan NULL untuk `service_package` & `custom_design`, wajib valid saat
  -- keduanya terisi pada `item_type = 'template'`).
  CONSTRAINT fk_order_items_template_version
    FOREIGN KEY (template_id, template_version_id)
    REFERENCES public.template_versions (template_id, id)
    ON DELETE RESTRICT,
  CONSTRAINT uq_order_items_order_item_type
    UNIQUE (order_id, item_type),
  CONSTRAINT chk_order_items_quantity_one
    CHECK (quantity = 1),
  CONSTRAINT chk_order_items_unit_price_nonneg
    CHECK (unit_price_idr >= 0),
  CONSTRAINT chk_order_items_line_total_calc
    CHECK (line_total_idr = unit_price_idr * quantity),
  CONSTRAINT chk_order_items_snapshot_obj
    CHECK (jsonb_typeof(product_snapshot) = 'object'),
  -- Aturan referensi item per `item_type` sesuai Tahap 6A.
  CONSTRAINT chk_order_items_ref_by_type
    CHECK (
      (
        item_type = 'template'
        AND template_id IS NOT NULL
        AND template_version_id IS NOT NULL
        AND service_package_id IS NULL
      )
      OR (
        item_type = 'service_package'
        AND service_package_id IS NOT NULL
        AND template_id IS NULL
        AND template_version_id IS NULL
      )
      OR (
        item_type = 'custom_design'
        AND template_id IS NULL
        AND template_version_id IS NULL
        AND service_package_id IS NULL
      )
    )
);
