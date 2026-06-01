-- ============================================================
-- BudgetOS V3 — Migration SQL (CORRIGÉE)
-- Toutes les tables sont créées AVANT les politiques RLS
-- qui font des références croisées entre tables
-- ============================================================

-- ── ÉTAPE 1 : Créer TOUTES les tables ───────────────────────

-- Assets (Patrimoine)
CREATE TABLE IF NOT EXISTS public.assets (
  id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type          TEXT NOT NULL CHECK (type IN ('immobilier','actions','crypto','livret','assurance_vie','autre')),
  name          TEXT NOT NULL,
  symbol        TEXT,
  quantity      NUMERIC(18,8),
  buy_price     NUMERIC(12,2),
  current_value NUMERIC(12,2) NOT NULL DEFAULT 0,
  currency      TEXT NOT NULL DEFAULT 'EUR',
  notes         TEXT,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assets_user ON public.assets(user_id);

-- Asset Valuations
CREATE TABLE IF NOT EXISTS public.asset_valuations (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  asset_id    UUID NOT NULL REFERENCES public.assets(id) ON DELETE CASCADE,
  value       NUMERIC(12,2) NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_valuations_asset ON public.asset_valuations(asset_id, recorded_at DESC);

-- Households (créé AVANT household_members pour la FK)
CREATE TABLE IF NOT EXISTS public.households (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL,
  created_by  UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  invite_code TEXT UNIQUE NOT NULL DEFAULT lower(substr(md5(random()::text), 1, 8)),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Household Members (créé APRÈS households pour la FK)
CREATE TABLE IF NOT EXISTS public.household_members (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  user_id      UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role         TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('admin','member','viewer')),
  joined_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(household_id, user_id)
);

-- Household Expenses
CREATE TABLE IF NOT EXISTS public.household_expenses (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  household_id UUID NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  paid_by      UUID NOT NULL REFERENCES auth.users(id),
  name         TEXT NOT NULL,
  amount       NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  date         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  category_id  TEXT,
  split_mode   TEXT NOT NULL DEFAULT 'equal' CHECK (split_mode IN ('equal','custom','paid_by_one')),
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_household_expenses ON public.household_expenses(household_id, date DESC);

-- Chat Sessions
CREATE TABLE IF NOT EXISTS public.chat_sessions (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL DEFAULT 'Nouvelle conversation',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Chat Messages
CREATE TABLE IF NOT EXISTS public.chat_messages (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES public.chat_sessions(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_session ON public.chat_messages(session_id, created_at);

-- ── ÉTAPE 2 : Activer RLS sur toutes les tables ──────────────

ALTER TABLE public.assets              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.asset_valuations    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.households          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_expenses  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages       ENABLE ROW LEVEL SECURITY;

-- ── ÉTAPE 3 : Créer les politiques RLS ──────────────────────
-- Maintenant que TOUTES les tables existent,
-- les références croisées dans les politiques fonctionnent.

-- Assets
CREATE POLICY "assets_all_own" ON public.assets
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Asset Valuations (accès via la table assets)
CREATE POLICY "valuations_select_own" ON public.asset_valuations
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.assets a
      WHERE a.id = asset_id AND a.user_id = auth.uid()
    )
  );

CREATE POLICY "valuations_insert_own" ON public.asset_valuations
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.assets a
      WHERE a.id = asset_id AND a.user_id = auth.uid()
    )
  );

-- Households — maintenant household_members existe ✓
CREATE POLICY "households_select_member" ON public.households
  FOR SELECT USING (
    auth.uid() = created_by
    OR EXISTS (
      SELECT 1 FROM public.household_members hm
      WHERE hm.household_id = id AND hm.user_id = auth.uid()
    )
  );

CREATE POLICY "households_insert_own" ON public.households
  FOR INSERT WITH CHECK (auth.uid() = created_by);

CREATE POLICY "households_update_own" ON public.households
  FOR UPDATE USING (auth.uid() = created_by);

-- Household Members
CREATE POLICY "members_select_household" ON public.household_members
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.household_members hm2
      WHERE hm2.household_id = household_id
        AND hm2.user_id = auth.uid()
    )
  );

CREATE POLICY "members_insert_own" ON public.household_members
  FOR INSERT WITH CHECK (
    -- Admin du foyer OU join par invite_code (géré dans l'API)
    user_id = auth.uid()
  );

CREATE POLICY "members_delete_own" ON public.household_members
  FOR DELETE USING (user_id = auth.uid());

-- Household Expenses
CREATE POLICY "hh_expenses_member" ON public.household_expenses
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.household_members hm
      WHERE hm.household_id = household_id
        AND hm.user_id = auth.uid()
    )
  );

-- Chat Sessions
CREATE POLICY "sessions_all_own" ON public.chat_sessions
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Chat Messages (accès via chat_sessions)
CREATE POLICY "messages_session_own" ON public.chat_messages
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.chat_sessions cs
      WHERE cs.id = session_id AND cs.user_id = auth.uid()
    )
  );

-- ── VÉRIFICATION FINALE ──────────────────────────────────────
DO $$
BEGIN
  RAISE NOTICE '✅ Migration V3 BudgetOS terminée !';
  RAISE NOTICE '   Tables créées dans le bon ordre :';
  RAISE NOTICE '   1. assets + asset_valuations';
  RAISE NOTICE '   2. households';
  RAISE NOTICE '   3. household_members (après households)';
  RAISE NOTICE '   4. household_expenses';
  RAISE NOTICE '   5. chat_sessions + chat_messages';
  RAISE NOTICE '   RLS activé et politiques créées ✓';
END $$;
