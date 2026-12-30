-- ============================================================================
-- DisputeOps Agent — Supabase PostgreSQL Schema & Seed Script
-- 6 Core Tables + Row Level Security (RLS) + Storage Bucket
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. store_policies
CREATE TABLE IF NOT EXISTS public.store_policies (
  id TEXT PRIMARY KEY DEFAULT 'default',
  store_name TEXT NOT NULL DEFAULT 'Toko Cerah UMKM',
  max_claim_hours INTEGER NOT NULL DEFAULT 48 CHECK (max_claim_hours >= 1),
  low_risk_max_score INTEGER NOT NULL DEFAULT 34 CHECK (low_risk_max_score >= 0 AND low_risk_max_score <= 98),
  medium_risk_max_score INTEGER NOT NULL DEFAULT 64 CHECK (medium_risk_max_score > low_risk_max_score AND medium_risk_max_score <= 99),
  anomaly_value_threshold BIGINT NOT NULL DEFAULT 500000 CHECK (anomaly_value_threshold >= 0),
  voucher_compensation_percent INTEGER NOT NULL DEFAULT 25 CHECK (voucher_compensation_percent >= 5 AND voucher_compensation_percent <= 100),
  require_unboxing_video_on_high_risk BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. buyers
CREATE TABLE IF NOT EXISTS public.buyers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  total_orders_90d INTEGER NOT NULL DEFAULT 1,
  total_claims_90d INTEGER NOT NULL DEFAULT 0,
  refund_ratio_90d NUMERIC(5,4) NOT NULL DEFAULT 0,
  account_age_days INTEGER NOT NULL DEFAULT 180,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. orders
CREATE TABLE IF NOT EXISTS public.orders (
  id TEXT PRIMARY KEY,
  buyer_id TEXT NOT NULL REFERENCES public.buyers(id) ON DELETE CASCADE,
  sku TEXT NOT NULL,
  product_name TEXT NOT NULL,
  unit_price BIGINT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  total_amount BIGINT NOT NULL,
  courier_name TEXT NOT NULL,
  tracking_number TEXT NOT NULL,
  delivery_status TEXT NOT NULL DEFAULT 'DELIVERED',
  shipped_at TIMESTAMPTZ NOT NULL,
  delivered_at TIMESTAMPTZ NOT NULL,
  expected_visual_desc TEXT NOT NULL
);

-- 4. disputes
CREATE TABLE IF NOT EXISTS public.disputes (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  buyer_id TEXT NOT NULL REFERENCES public.buyers(id) ON DELETE CASCADE,
  complaint_text TEXT NOT NULL,
  claimed_at TIMESTAMPTZ NOT NULL,
  evidence_photo_url TEXT NOT NULL,
  evidence_photo_hash TEXT NOT NULL,
  evidence_visual_hint JSONB NOT NULL,
  preferred_resolution TEXT NOT NULL DEFAULT 'FULL_REFUND',
  status TEXT NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW', 'INVESTIGATING', 'AWAITING_APPROVAL', 'RESOLVED')),
  fraud_score INTEGER,
  risk_level TEXT CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH')),
  score_breakdown JSONB,
  recommendation TEXT CHECK (recommendation IN ('FULL_REFUND', 'PARTIAL_VOUCHER', 'RESHIP', 'REJECT')),
  investigation_source TEXT CHECK (investigation_source IN ('ai', 'fallback')),
  investigation_summary TEXT,
  draft_response TEXT,
  investigation_duration_ms INTEGER,
  final_action TEXT CHECK (final_action IN ('FULL_REFUND', 'PARTIAL_VOUCHER', 'RESHIP', 'REJECT')),
  final_amount BIGINT,
  saved_amount BIGINT NOT NULL DEFAULT 0,
  resolution_ref TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. agent_traces
CREATE TABLE IF NOT EXISTS public.agent_traces (
  id TEXT PRIMARY KEY,
  dispute_id TEXT NOT NULL REFERENCES public.disputes(id) ON DELETE CASCADE,
  step_order INTEGER NOT NULL,
  tool_name TEXT NOT NULL,
  phase TEXT NOT NULL CHECK (phase IN ('INVESTIGATION', 'EXECUTION')),
  status TEXT NOT NULL CHECK (status IN ('COMPLETED', 'ERROR')),
  summary TEXT NOT NULL,
  duration_ms INTEGER NOT NULL,
  tool_input JSONB NOT NULL DEFAULT '{}'::jsonb,
  tool_output JSONB NOT NULL DEFAULT '{}'::jsonb,
  source TEXT NOT NULL CHECK (source IN ('ai', 'fallback', 'hitl')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  dispute_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  buyer_name TEXT NOT NULL,
  sku TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'Guest Demo Seller',
  decision_mode TEXT NOT NULL CHECK (decision_mode IN ('APPROVE', 'MODIFY', 'REJECT')),
  agent_recommendation TEXT NOT NULL CHECK (agent_recommendation IN ('FULL_REFUND', 'PARTIAL_VOUCHER', 'RESHIP', 'REJECT')),
  final_action TEXT NOT NULL CHECK (final_action IN ('FULL_REFUND', 'PARTIAL_VOUCHER', 'RESHIP', 'REJECT')),
  dispute_amount BIGINT NOT NULL,
  compensated_amount BIGINT NOT NULL,
  saved_margin_amount BIGINT NOT NULL,
  fraud_score INTEGER NOT NULL,
  response_sent TEXT NOT NULL,
  transaction_ref TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON public.orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_disputes_order_id ON public.disputes(order_id);
CREATE INDEX IF NOT EXISTS idx_disputes_buyer_id ON public.disputes(buyer_id);
CREATE INDEX IF NOT EXISTS idx_disputes_status ON public.disputes(status);
CREATE INDEX IF NOT EXISTS idx_traces_dispute_id ON public.agent_traces(dispute_id, step_order);
CREATE INDEX IF NOT EXISTS idx_audit_created_at ON public.audit_logs(created_at DESC);

-- ============================================================================
-- Row Level Security (RLS)
-- Guest-First Demo Mode + Explicit Data API Grants
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO anon, authenticated;

ALTER TABLE public.store_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.buyers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_traces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY['store_policies','buyers','orders','disputes','agent_traces','audit_logs']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "demo_public_read_%I" ON public.%I', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS "demo_public_write_%I" ON public.%I', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS "demo_public_access_%I" ON public.%I', tbl, tbl);
    EXECUTE format('CREATE POLICY "demo_public_access_%I" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)', tbl, tbl);
  END LOOP;
END $$;

-- Storage bucket for evidence images (optional)
INSERT INTO storage.buckets (id, name, public)
VALUES ('dispute-evidence', 'dispute-evidence', true)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- Idempotent Default Policy Seed
-- ============================================================================
INSERT INTO public.store_policies (
  id, store_name, max_claim_hours, low_risk_max_score, medium_risk_max_score,
  anomaly_value_threshold, voucher_compensation_percent, require_unboxing_video_on_high_risk
) VALUES (
  'default', 'Toko Cerah UMKM', 48, 34, 64, 500000, 25, true
)
ON CONFLICT (id) DO UPDATE SET
  store_name = EXCLUDED.store_name,
  max_claim_hours = EXCLUDED.max_claim_hours,
  low_risk_max_score = EXCLUDED.low_risk_max_score,
  medium_risk_max_score = EXCLUDED.medium_risk_max_score,
  anomaly_value_threshold = EXCLUDED.anomaly_value_threshold,
  voucher_compensation_percent = EXCLUDED.voucher_compensation_percent,
  require_unboxing_video_on_high_risk = EXCLUDED.require_unboxing_video_on_high_risk;
