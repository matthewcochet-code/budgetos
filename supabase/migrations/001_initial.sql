-- ============================================================
-- BudgetOS - Migration SQL Complète
-- À exécuter dans : Supabase Dashboard → SQL Editor
-- ============================================================

-- ── EXTENSION UUID ──────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLE : profiles (informations utilisateur)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  name        TEXT,
  currency    TEXT NOT NULL DEFAULT 'EUR',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── RLS profiles ────────────────────────────────────────────
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- ── Trigger : créer le profil automatiquement à l'inscription ──
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1))
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- TABLE : monthly_periods (cœur du système temporel)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.monthly_periods (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  year            INTEGER NOT NULL CHECK (year >= 2020 AND year <= 2100),
  month           INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
  status          TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed', 'projected')),
  total_income    NUMERIC(12,2),
  total_expenses  NUMERIC(12,2),
  total_savings   NUMERIC(12,2),
  balance         NUMERIC(12,2),
  opened_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at       TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, year, month)
);

CREATE INDEX IF NOT EXISTS idx_periods_user_year_month ON public.monthly_periods(user_id, year, month);

ALTER TABLE public.monthly_periods ENABLE ROW LEVEL SECURITY;

CREATE POLICY "periods_all_own" ON public.monthly_periods
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- TABLE : monthly_incomes (revenus par période)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.monthly_incomes (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  period_id       UUID NOT NULL REFERENCES public.monthly_periods(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  amount          NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  type            TEXT NOT NULL DEFAULT 'other'
                    CHECK (type IN ('salary','secondary','exceptional','freelance','investment','rental','other')),
  is_recurring    BOOLEAN NOT NULL DEFAULT FALSE,
  received_at     TIMESTAMPTZ,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_incomes_period ON public.monthly_incomes(period_id);
CREATE INDEX IF NOT EXISTS idx_incomes_user ON public.monthly_incomes(user_id);

ALTER TABLE public.monthly_incomes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "incomes_all_own" ON public.monthly_incomes
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- TABLE : monthly_expenses (dépenses par période)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.monthly_expenses (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  period_id       UUID NOT NULL REFERENCES public.monthly_periods(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id     TEXT,          -- Nom de la catégorie (simplifié sans table liée pour le MVP)
  fixed_charge_id UUID,          -- Référence si générée depuis une charge fixe
  name            TEXT NOT NULL,
  amount          NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  date            TIMESTAMPTZ NOT NULL,
  source          TEXT NOT NULL DEFAULT 'manual'
                    CHECK (source IN ('manual','fixed_charge','recurring_rule','import')),
  is_recurring    BOOLEAN NOT NULL DEFAULT FALSE,
  notes           TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expenses_period ON public.monthly_expenses(period_id);
CREATE INDEX IF NOT EXISTS idx_expenses_user_date ON public.monthly_expenses(user_id, date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON public.monthly_expenses(category_id);

ALTER TABLE public.monthly_expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "expenses_all_own" ON public.monthly_expenses
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- TABLE : fixed_charges (charges fixes avec versioning)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.fixed_charges (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id     TEXT,
  name            TEXT NOT NULL,
  current_amount  NUMERIC(12,2) NOT NULL CHECK (current_amount >= 0),
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,
  day_of_month    INTEGER CHECK (day_of_month >= 1 AND day_of_month <= 31),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_fixed_charges_user ON public.fixed_charges(user_id);

ALTER TABLE public.fixed_charges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "fixed_charges_all_own" ON public.fixed_charges
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- TABLE : fixed_charge_versions (historique des montants)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.fixed_charge_versions (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  fixed_charge_id  UUID NOT NULL REFERENCES public.fixed_charges(id) ON DELETE CASCADE,
  amount           NUMERIC(12,2) NOT NULL CHECK (amount >= 0),
  effective_from   TIMESTAMPTZ NOT NULL,
  effective_to     TIMESTAMPTZ,          -- NULL = version actuelle
  reason           TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_versions_charge ON public.fixed_charge_versions(fixed_charge_id, effective_from);

ALTER TABLE public.fixed_charge_versions ENABLE ROW LEVEL SECURITY;

-- Les versions sont accessibles via la charge fixe parente (même user)
CREATE POLICY "versions_select_own" ON public.fixed_charge_versions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.fixed_charges fc
      WHERE fc.id = fixed_charge_id AND fc.user_id = auth.uid()
    )
  );

CREATE POLICY "versions_insert_own" ON public.fixed_charge_versions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.fixed_charges fc
      WHERE fc.id = fixed_charge_id AND fc.user_id = auth.uid()
    )
  );

CREATE POLICY "versions_update_own" ON public.fixed_charge_versions
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.fixed_charges fc
      WHERE fc.id = fixed_charge_id AND fc.user_id = auth.uid()
    )
  );

CREATE POLICY "versions_delete_own" ON public.fixed_charge_versions
  FOR DELETE USING (
    EXISTS (
      SELECT 1 FROM public.fixed_charges fc
      WHERE fc.id = fixed_charge_id AND fc.user_id = auth.uid()
    )
  );

-- ============================================================
-- TABLE : savings_goals (objectifs d'épargne)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.savings_goals (
  id                   UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id              UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name                 TEXT NOT NULL,
  description          TEXT,
  icon                 TEXT NOT NULL DEFAULT '🎯',
  color                TEXT NOT NULL DEFAULT '#3b82f6',
  target_amount        NUMERIC(12,2) NOT NULL CHECK (target_amount > 0),
  current_amount       NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
  monthly_contribution NUMERIC(12,2),
  target_date          TIMESTAMPTZ,
  status               TEXT NOT NULL DEFAULT 'active'
                         CHECK (status IN ('active','completed','paused','abandoned')),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goals_user ON public.savings_goals(user_id);

ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "goals_all_own" ON public.savings_goals
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- TABLE : goal_contributions (historique des versements)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.goal_contributions (
  id       UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  goal_id  UUID NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  amount   NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  date     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes    TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.goal_contributions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "contributions_select_own" ON public.goal_contributions
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.savings_goals sg
      WHERE sg.id = goal_id AND sg.user_id = auth.uid()
    )
  );

CREATE POLICY "contributions_insert_own" ON public.goal_contributions
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.savings_goals sg
      WHERE sg.id = goal_id AND sg.user_id = auth.uid()
    )
  );

-- ============================================================
-- DONNÉES INITIALES : Aucune (tout est créé par l'utilisateur)
-- ============================================================

-- ============================================================
-- VÉRIFICATION FINALE
-- ============================================================
DO $$
BEGIN
  RAISE NOTICE '✅ Migration BudgetOS terminée avec succès !';
  RAISE NOTICE '   Tables créées : profiles, monthly_periods, monthly_incomes,';
  RAISE NOTICE '                   monthly_expenses, fixed_charges, fixed_charge_versions,';
  RAISE NOTICE '                   savings_goals, goal_contributions';
  RAISE NOTICE '   RLS activé sur toutes les tables ✓';
  RAISE NOTICE '   Trigger création profil automatique ✓';
END $$;
