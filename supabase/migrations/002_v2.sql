-- ============================================================
-- BudgetOS V2 — Migration SQL
-- À exécuter APRÈS la migration 001_initial.sql
-- ============================================================

-- ── TABLE : notifications (alertes in-app) ──────────────────
CREATE TABLE IF NOT EXISTS public.notifications (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type        TEXT NOT NULL CHECK (type IN (
                'anomaly','overdraft_risk','savings_drop','period_closing',
                'fixed_charge_changed','savings_recommendation',
                'monthly_summary','goal_reached','import_complete'
              )),
  title       TEXT NOT NULL,
  message     TEXT NOT NULL,
  data        JSONB,
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_user_date ON public.notifications(user_id, created_at DESC);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notifications_all_own" ON public.notifications
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── TABLE : csv_imports (historique des imports) ─────────────
CREATE TABLE IF NOT EXISTS public.csv_imports (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  period_id       UUID REFERENCES public.monthly_periods(id) ON DELETE SET NULL,
  filename        TEXT NOT NULL,
  total_rows      INTEGER NOT NULL DEFAULT 0,
  imported_rows   INTEGER NOT NULL DEFAULT 0,
  skipped_rows    INTEGER NOT NULL DEFAULT 0,
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','processing','completed','failed')),
  error_message   TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.csv_imports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "imports_all_own" ON public.csv_imports
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ── COLONNE : notification_email sur profiles ────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notification_email     BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS notification_anomaly   BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS notification_monthly   BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS last_monthly_email_at  TIMESTAMPTZ;

-- ── COLONNE : unread_count vue matérialisée ──────────────────
-- Vue simple pour compter les notifs non lues par user
CREATE OR REPLACE VIEW public.notification_counts AS
  SELECT user_id, COUNT(*) FILTER (WHERE NOT is_read) AS unread_count
  FROM public.notifications
  GROUP BY user_id;

-- ── FONCTION : créer une notification automatiquement ────────
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id UUID,
  p_type    TEXT,
  p_title   TEXT,
  p_message TEXT,
  p_data    JSONB DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  v_id UUID;
BEGIN
  INSERT INTO public.notifications (user_id, type, title, message, data)
  VALUES (p_user_id, p_type, p_title, p_message, p_data)
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DO $$
BEGIN
  RAISE NOTICE '✅ Migration V2 BudgetOS terminée !';
  RAISE NOTICE '   Tables ajoutées : notifications, csv_imports';
  RAISE NOTICE '   Colonnes ajoutées : profiles (notification prefs)';
  RAISE NOTICE '   Vue créée : notification_counts';
END $$;
