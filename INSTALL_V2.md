# BudgetOS V2 — Guide d'installation (Windows)

> Ce guide suppose que vous avez déjà installé et fait fonctionner la V1.

---

## CE QUI EST NOUVEAU EN V2

| Fonctionnalité | Description |
|---|---|
| 📥 Import CSV | Importez vos relevés bancaires en un clic |
| 📊 Comparaison | Comparez deux mois côte à côte avec graphiques radar |
| 📄 Export PDF | Rapport mensuel complet téléchargeable |
| 🔔 Notifications | Centre de notifications in-app avec badge |
| 📧 Emails auto | Résumé mensuel + alertes anomalies par email |
| 📱 PWA mobile | Application installable sur téléphone |

---

## ÉTAPE 1 — Copier les nouveaux fichiers dans votre projet

Décompressez `budgetos-v2.zip` et copiez **par-dessus** votre dossier V1 existant.

Les fichiers modifiés :
- `package.json` → nouvelles dépendances
- `next.config.js` → support PWA
- `components/layout/Sidebar.tsx` → nouveaux liens nav
- `app/dashboard/page.tsx` → bouton PDF
- `app/settings/page.tsx` → préférences email

Les nouveaux fichiers/dossiers :
- `app/import/` → page import CSV
- `app/compare/` → page comparaison
- `app/notifications/` → page notifications
- `app/api/import/`, `/export/`, `/cron/`, `/analytics/compare/`
- `components/pdf/`, `emails/`
- `supabase/migrations/002_v2.sql`
- `public/manifest.json`

---

## ÉTAPE 2 — Configurer Resend (emails gratuits)

### 2.1 Créer un compte Resend
1. Allez sur **https://resend.com** → "Sign up" (gratuit : 3000 emails/mois)
2. Vérifiez votre email de confirmation

### 2.2 Créer une clé API
1. Dashboard Resend → **API Keys** → **Create API Key**
2. Copiez la clé (commence par `re_`)

### 2.3 Vérifier votre domaine (optionnel pour les tests)
- **Sans domaine** : utilisez l'adresse `onboarding@resend.dev` comme expéditeur (limité)
- **Avec domaine** : Resend → Domains → Add Domain → suivez les instructions DNS

### 2.4 Mettre à jour `.env.local`
```
RESEND_API_KEY=re_VotreCleIci
RESEND_FROM_EMAIL=votre@email.com
NEXT_PUBLIC_APP_URL=http://localhost:3000
CRON_SECRET=un_secret_solide_changez_moi
```

---

## ÉTAPE 3 — Exécuter la migration SQL V2

1. Supabase Dashboard → **SQL Editor** → **New query**
2. Copiez le contenu de `supabase/migrations/002_v2.sql`
3. Cliquez **Run**
4. ✅ Vous devez voir : `Migration V2 BudgetOS terminée !`

---

## ÉTAPE 4 — Installer les nouvelles dépendances

```powershell
npm install
```

Les nouveaux packages installés :
- `@react-pdf/renderer` → génération PDF
- `resend` → envoi d'emails
- `papaparse` → parsing CSV
- `next-pwa` → application mobile installable

---

## ÉTAPE 5 — Lancer l'application

```powershell
npm run dev
```

---

## ÉTAPE 6 — Configurer les CRON jobs Supabase (emails automatiques)

Pour que les emails s'envoient automatiquement chaque mois :

1. Supabase Dashboard → **SQL Editor** → New query
2. Exécutez ces commandes pour activer pg_cron :

```sql
-- Activer l'extension pg_cron
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Email résumé mensuel : le 2 de chaque mois à 8h
SELECT cron.schedule(
  'monthly-budget-email',
  '0 8 2 * *',
  $$
    SELECT net.http_post(
      url := 'https://VOTRE_APP.vercel.app/api/cron/monthly-email',
      headers := '{"Content-Type": "application/json", "x-cron-secret": "VOTRE_CRON_SECRET"}'::jsonb,
      body := '{}'::jsonb
    );
  $$
);

-- Vérification anomalies : tous les jours à 18h
SELECT cron.schedule(
  'daily-anomaly-check',
  '0 18 * * *',
  $$
    SELECT net.http_post(
      url := 'https://VOTRE_APP.vercel.app/api/cron/anomaly-check',
      headers := '{"Content-Type": "application/json", "x-cron-secret": "VOTRE_CRON_SECRET"}'::jsonb,
      body := '{}'::jsonb
    );
  $$
);
```

> Remplacez `VOTRE_APP.vercel.app` et `VOTRE_CRON_SECRET` par vos vraies valeurs.

**En local (pour tester)**, utilisez un terminal PowerShell :
```powershell
# Tester l'email manuellement
Invoke-WebRequest -Uri "http://localhost:3000/api/cron/monthly-email" -Method POST -Headers @{"x-cron-secret"="budgetos_cron_secret_changez_moi_en_prod"; "Content-Type"="application/json"} -Body "{}"

# Tester la détection d'anomalies
Invoke-WebRequest -Uri "http://localhost:3000/api/cron/anomaly-check" -Method POST -Headers @{"x-cron-secret"="budgetos_cron_secret_changez_moi_en_prod"; "Content-Type"="application/json"} -Body "{}"
```

---

## ÉTAPE 7 — Installer l'app sur mobile (PWA)

### Sur Android (Chrome)
1. Ouvrez votre app dans Chrome mobile
2. Menu (⋮) → **"Ajouter à l'écran d'accueil"**
3. L'app apparaît comme une vraie app native

### Sur iOS (Safari)
1. Ouvrez votre app dans Safari
2. Bouton partage (□↑) → **"Sur l'écran d'accueil"**

> Pour que la PWA fonctionne, vous devez être en HTTPS (production Vercel) ou en localhost.

---

## 🚨 Problèmes courants

### Erreur "Cannot find module 'react-pdf/renderer'"
```powershell
npm install @react-pdf/renderer
```

### Erreur "Cannot find module 'papaparse'"
```powershell
npm install papaparse @types/papaparse
```

### Les emails ne s'envoient pas
- Vérifiez que `RESEND_API_KEY` est bien dans `.env.local`
- Redémarrez le serveur après toute modification du `.env.local`
- Testez sur https://resend.com → "Send an email" pour vérifier la clé

### Le PDF se génère mais est vide
- Vérifiez qu'il y a des données pour le mois sélectionné (revenus + dépenses)
- Regardez les logs du terminal pour les erreurs

### La PWA ne s'installe pas
- En développement (`npm run dev`), la PWA est désactivée intentionnellement
- Déployez sur Vercel pour tester la PWA en production

---

## ✅ Checklist V2

- [ ] Fichiers V2 copiés dans le projet
- [ ] `npm install` exécuté
- [ ] Migration `002_v2.sql` exécutée dans Supabase
- [ ] Clé Resend ajoutée dans `.env.local`
- [ ] `npm run dev` fonctionne sans erreur
- [ ] Test import CSV : onglet "Importer CSV"
- [ ] Test comparaison : onglet "Comparer"
- [ ] Test export PDF : bouton sur le dashboard
- [ ] Test email : endpoint CRON appelé manuellement
- [ ] Notifications visibles dans le centre de notifs

---

*BudgetOS V2 — Mai 2026*
