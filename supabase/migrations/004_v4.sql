-- ============================================================
-- BudgetOS — Migration V4 (Catégorie 1)
-- À exécuter dans : Supabase Dashboard → SQL Editor
-- ============================================================

-- ============================================================
-- 1.1 TABLE : subscriptions (suivi d'abonnements)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  amount           NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  frequency        TEXT NOT NULL DEFAULT 'monthly'
                     CHECK (frequency IN ('weekly','monthly','annual')),
  category_id      TEXT,
  renewal_date     DATE NOT NULL,
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  notes            TEXT,
  color            TEXT NOT NULL DEFAULT '#6366f1',
  icon             TEXT NOT NULL DEFAULT 'CreditCard',
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_renewal ON public.subscriptions(renewal_date);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "subscriptions_all_own" ON public.subscriptions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- 1.2 TABLE : category_rules (règles auto-catégorisation)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.category_rules (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  pattern      TEXT NOT NULL,                -- texte à matcher (insensible casse)
  category_id  TEXT NOT NULL,
  priority     INTEGER NOT NULL DEFAULT 0,   -- priorité (plus haut = appliqué en premier)
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_category_rules_user ON public.category_rules(user_id, priority DESC);

ALTER TABLE public.category_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "category_rules_all_own" ON public.category_rules
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- 1.3 TABLE : budget_envelopes (budget par enveloppes)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.budget_envelopes (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id  TEXT NOT NULL,
  month        INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  year         INTEGER NOT NULL CHECK (year >= 2020 AND year <= 2100),
  amount_limit NUMERIC(10,2) NOT NULL CHECK (amount_limit > 0),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, category_id, year, month)
);

CREATE INDEX IF NOT EXISTS idx_budget_envelopes_user_period ON public.budget_envelopes(user_id, year, month);

ALTER TABLE public.budget_envelopes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "budget_envelopes_all_own" ON public.budget_envelopes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- 1.4 TABLE : debts (gestion de dettes)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.debts (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id          UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  initial_capital  NUMERIC(12,2) NOT NULL CHECK (initial_capital > 0),
  remaining_capital NUMERIC(12,2) NOT NULL CHECK (remaining_capital >= 0),
  interest_rate    NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (interest_rate >= 0),
  monthly_payment  NUMERIC(10,2) NOT NULL CHECK (monthly_payment > 0),
  end_date         DATE,
  category         TEXT NOT NULL DEFAULT 'other'
                     CHECK (category IN ('mortgage','car','personal','student','other')),
  is_active        BOOLEAN NOT NULL DEFAULT TRUE,
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_debts_user ON public.debts(user_id);

ALTER TABLE public.debts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "debts_all_own" ON public.debts
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
