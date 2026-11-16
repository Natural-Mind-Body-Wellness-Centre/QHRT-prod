-- ============================================================================
-- Helcim billing columns
-- Run if you already applied 023_billing.sql before Helcim support.
-- Safe to run more than once.
-- ============================================================================

ALTER TABLE public.billing_customers
  ALTER COLUMN stripe_customer_id DROP NOT NULL;

ALTER TABLE public.billing_customers
  ADD COLUMN IF NOT EXISTS helcim_customer_code TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS billing_customers_helcim_customer_code_key
  ON public.billing_customers (helcim_customer_code)
  WHERE helcim_customer_code IS NOT NULL;

ALTER TABLE public.billing_entitlements
  ADD COLUMN IF NOT EXISTS helcim_transaction_id TEXT;

ALTER TABLE public.billing_entitlements
  DROP CONSTRAINT IF EXISTS billing_entitlements_source_check;

ALTER TABLE public.billing_entitlements
  ADD CONSTRAINT billing_entitlements_source_check
  CHECK (source IN ('stripe', 'helcim', 'demo', 'grant'));
