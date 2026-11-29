-- ============================================================================
-- QHRT billing
-- Catalog lives in the app (lib/billing/catalog.ts) so we can sell modules,
-- a full program, or a later subscription without another schema rewrite.
-- This file stores customers, entitlements, and processor event ids.
-- Run after 022_reflection_library.sql in the Supabase SQL Editor.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.billing_customers (
  user_id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  stripe_customer_id TEXT UNIQUE,
  helcim_customer_code TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.billing_entitlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  offer_key TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('stripe', 'helcim', 'demo', 'grant')),
  stripe_checkout_session_id TEXT,
  stripe_subscription_id TEXT,
  helcim_transaction_id TEXT,
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ,
  UNIQUE (user_id, offer_key)
);

CREATE INDEX IF NOT EXISTS idx_billing_entitlements_user
  ON public.billing_entitlements (user_id);

CREATE TABLE IF NOT EXISTS public.billing_events (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.billing_customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_entitlements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their billing customer" ON public.billing_customers;
CREATE POLICY "Users can view their billing customer"
  ON public.billing_customers FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view their entitlements" ON public.billing_entitlements;
CREATE POLICY "Users can view their entitlements"
  ON public.billing_entitlements FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);
