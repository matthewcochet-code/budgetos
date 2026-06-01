# 📦 BudgetOS — Guide d'installation complet (Windows)

> Guide adapté pour débutants. Chaque étape est expliquée en détail.

---

## ÉTAPE 0 — Ce que vous allez installer

| Outil | Rôle |
|---|---|
| **Node.js** | Le moteur qui fait tourner Next.js |
| **npm** | Gestionnaire de paquets (installé avec Node.js) |
| **Git** | Optionnel, pour versionner votre code |
| **VS Code** | Éditeur de code recommandé |

---

## ÉTAPE 1 — Installer Node.js

1. Allez sur **https://nodejs.org**
2. Cliquez sur le bouton **"LTS"** (version stable recommandée)
3. Téléchargez et lancez l'installateur `.msi`
4. Suivez les étapes (tout laisser par défaut, cliquez "Next")
5. ✅ Vérification : ouvrez **PowerShell** et tapez :
   ```
   node --version
   ```
   Vous devez voir quelque chose comme : `v20.14.0`

---

## ÉTAPE 2 — Décompresser le projet

1. Décompressez le fichier `budgetos.zip` dans le dossier de votre choix
   - Exemple : `C:\Users\VotreNom\Documents\budgetos`
2. Ouvrez ce dossier dans **VS Code** :
   - Ouvrez VS Code → Fichier → Ouvrir le dossier → choisissez `budgetos`

---

## ÉTAPE 3 — Renommer les dossiers de routes dynamiques

> ⚠️ IMPORTANT : Windows ne permet pas de créer des dossiers avec des crochets `[` `]` via l'explorateur.
> Ces dossiers sont nécessaires pour Next.js (routes dynamiques comme `/api/incomes/[id]`).

Ouvrez un **terminal PowerShell** dans VS Code (`Ctrl+ù` ou Terminal → Nouveau terminal) et exécutez ces commandes **une par une** :

```powershell
# Routes des revenus
Rename-Item "app\api\incomes\id_route" "[id]"

# Routes des dépenses
Rename-Item "app\api\expenses\id_route" "[id]"

# Routes des charges fixes
Rename-Item "app\api\fixed-charges\id_route" "[id]"
Rename-Item "app\api\fixed-charges\id_versions" "[id]\versions"

# Si la commande ci-dessus échoue, faites en 2 temps :
# New-Item -ItemType Directory "app\api\fixed-charges\[id]\versions"
# Move-Item "app\api\fixed-charges\id_versions\route.ts" "app\api\fixed-charges\[id]\versions\route.ts"

# Routes des objectifs d'épargne
Rename-Item "app\api\savings-goals\id_route" "[id]"
Rename-Item "app\api\savings-goals\id_contribute" "[id]\contribute"
```

> 💡 Si Rename-Item échoue, vous pouvez faire manuellement dans l'Explorateur Windows :
> Clic droit → Renommer → tapez `[id]` (avec les crochets)

---

## ÉTAPE 4 — Configurer la base de données Supabase

### 4.1 — Exécuter la migration SQL

1. Allez sur **https://supabase.com/dashboard**
2. Cliquez sur votre projet
3. Dans le menu gauche, cliquez sur **"SQL Editor"**
4. Cliquez sur **"New query"**
5. Ouvrez le fichier `supabase/migrations/001_initial.sql` dans VS Code
6. **Copiez tout son contenu** (`Ctrl+A` puis `Ctrl+C`)
7. **Collez-le** dans l'éditeur SQL de Supabase
8. Cliquez sur **"Run"** (bouton vert ou `Ctrl+Entrée`)
9. ✅ Vous devez voir : `Migration BudgetOS terminée avec succès !`

### 4.2 — Configurer l'authentification Supabase

1. Dans votre projet Supabase → **Authentication** → **URL Configuration**
2. Ajoutez dans "Site URL" : `http://localhost:3000`
3. Dans "Redirect URLs", ajoutez : `http://localhost:3000/auth/callback`
4. Cliquez **Save**

---

## ÉTAPE 5 — Configurer les variables d'environnement

Le fichier `.env.local` est déjà pré-rempli avec vos clés Supabase.
✅ **Aucune modification nécessaire** pour démarrer.

> 📍 Si vous déployez plus tard sur Vercel, vous devrez y ajouter ces mêmes variables.

---

## ÉTAPE 6 — Configurer le layout des pages

Les pages applicatives nécessitent un layout de groupe Next.js.
Créez le fichier `app/layout-app.tsx` → il doit devenir le layout de toutes les pages protégées.

**Structure finale attendue :**
```
app/
├── layout.tsx          ← Root layout (déjà OK)
├── page.tsx            ← Redirection (déjà OK)
├── auth/               ← Pages login/register (déjà OK)
├── dashboard/
│   ├── layout.tsx      ← À créer (voir ci-dessous)
│   └── page.tsx
├── income/
│   ├── layout.tsx      ← Copier le même layout
│   └── page.tsx
...
```

**Copiez ce layout dans chaque dossier de page** (`dashboard`, `income`, `expenses`, `fixed-charges`, `savings`, `analytics`, `history`, `settings`) en créant un fichier `layout.tsx` :

```tsx
// app/dashboard/layout.tsx (et idem pour les autres)
import { redirect } from 'next/navigation'
import { createServerClient } from '@/lib/supabase/server'
import { Sidebar } from '@/components/layout/Sidebar'

export default async function PageLayout({ children }: { children: React.ReactNode }) {
  const supabase = createServerClient()
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) redirect('/auth/login')

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      <Sidebar />
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  )
}
```

> 💡 **Astuce** : En production avec Next.js, ce layout serait dans `app/(app)/layout.tsx` (route group).
> Pour simplifier l'installation Windows, on le met dans chaque dossier individuellement.

---

## ÉTAPE 7 — Installer les dépendances npm

Dans le terminal PowerShell de VS Code, depuis le dossier `budgetos` :

```powershell
npm install
```

⏳ Cette commande va télécharger tous les packages nécessaires (~200 MB).
Cela peut prendre **2 à 5 minutes** selon votre connexion.

✅ Vous devez voir à la fin : `added XXX packages`

---

## ÉTAPE 8 — Lancer l'application

```powershell
npm run dev
```

✅ Vous devez voir :
```
▲ Next.js 14.x.x
- Local:        http://localhost:3000
- Environments: .env.local
```

Ouvrez votre navigateur sur **http://localhost:3000**

---

## ÉTAPE 9 — Créer votre premier compte

1. Cliquez sur **"Créer un compte"**
2. Remplissez prénom, email, mot de passe
3. Si vous avez activé la confirmation email dans Supabase : vérifiez vos mails
4. Sinon : connectez-vous directement

> 💡 Pour désactiver la confirmation email (plus simple en dev) :
> Supabase Dashboard → Authentication → Email → **décochez "Confirm email"**

---

## ÉTAPE 10 — Premier démarrage de l'app

Une fois connecté :

1. **Dashboard** → Le tableau de bord s'affiche (vide pour l'instant)
2. **Revenus** → Ajoutez votre salaire
3. **Charges fixes** → Ajoutez loyer, Netflix, EDF...
4. **Dépenses** → Ajoutez vos dépenses du mois
5. **Objectifs** → Créez un objectif d'épargne
6. **Analytique** → Visualisez vos tendances

---

## 🚨 Problèmes courants et solutions

### "Cannot find module" ou erreur d'import
```powershell
# Supprimez le cache et réinstallez
Remove-Item -Recurse -Force node_modules
Remove-Item -Force package-lock.json
npm install
```

### "Error: supabaseUrl is required"
→ Vérifiez que le fichier `.env.local` existe et est bien rempli
→ Redémarrez le serveur après toute modification du `.env.local`

### Page blanche ou erreur 404
→ Vérifiez que les dossiers `[id]` ont bien été renommés (Étape 3)
→ Vérifiez dans VS Code que les chemins des fichiers sont corrects

### "Invalid API key" Supabase
→ Vérifiez les clés dans `.env.local` (pas d'espaces, pas de guillemets en trop)

### La page de connexion redirige en boucle
→ Vérifiez dans Supabase → Authentication → URL Configuration que `http://localhost:3000` est bien ajouté

### Erreur "RLS policy violation"
→ La migration SQL n'a pas été exécutée complètement
→ Réexécutez le fichier `001_initial.sql` depuis le début

---

## 🚀 Déploiement en production (Vercel)

Quand vous êtes prêt à mettre l'app en ligne gratuitement :

### 1. Créer un compte Vercel
- Allez sur **https://vercel.com** → Connexion avec GitHub

### 2. Pousser le code sur GitHub
```powershell
git init
git add .
git commit -m "Initial commit"
# Créez un repo sur github.com, puis :
git remote add origin https://github.com/votre-user/budgetos.git
git push -u origin main
```

### 3. Importer sur Vercel
- Vercel Dashboard → "Add New Project" → Sélectionnez votre repo GitHub
- Vercel détecte automatiquement Next.js

### 4. Ajouter les variables d'environnement sur Vercel
Dans Settings → Environment Variables, ajoutez :
```
NEXT_PUBLIC_SUPABASE_URL=https://gzsticvrxfrmvbywwxmd.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...
DATABASE_URL=postgresql://postgres:...
```

### 5. Mettre à jour Supabase pour la production
Dans Supabase → Authentication → URL Configuration :
- Site URL : `https://votre-app.vercel.app`
- Redirect URLs : `https://votre-app.vercel.app/auth/callback`

### 6. Déployer
```powershell
# Vercel redéploie automatiquement à chaque push sur main
git push
```

---

## 📁 Structure finale du projet

```
budgetos/
├── .env.local                    ← Vos clés (ne jamais partager !)
├── package.json
├── next.config.js
├── tailwind.config.ts
├── middleware.ts                 ← Protection des routes
├── app/
│   ├── layout.tsx                ← Layout racine
│   ├── page.tsx                  ← Redirection auto
│   ├── globals.css
│   ├── auth/
│   │   ├── login/page.tsx        ← Page de connexion
│   │   ├── register/page.tsx     ← Page d'inscription
│   │   └── callback/route.ts     ← Callback OAuth
│   ├── dashboard/page.tsx        ← Tableau de bord
│   ├── income/page.tsx           ← Gestion revenus
│   ├── expenses/page.tsx         ← Gestion dépenses
│   ├── fixed-charges/page.tsx    ← Charges fixes
│   ├── savings/page.tsx          ← Objectifs épargne
│   ├── analytics/page.tsx        ← Analytique
│   ├── history/page.tsx          ← Historique
│   ├── settings/page.tsx         ← Paramètres
│   └── api/                      ← Routes API
│       ├── analytics/dashboard/route.ts
│       ├── incomes/route.ts
│       ├── incomes/[id]/route.ts
│       ├── expenses/route.ts
│       ├── expenses/[id]/route.ts
│       ├── fixed-charges/route.ts
│       ├── fixed-charges/[id]/route.ts
│       ├── fixed-charges/[id]/versions/route.ts
│       ├── savings-goals/route.ts
│       ├── savings-goals/[id]/route.ts
│       ├── savings-goals/[id]/contribute/route.ts
│       └── periods/route.ts
├── components/
│   ├── ui/                       ← Composants UI (Button, Card, etc.)
│   ├── layout/                   ← Sidebar, Header
│   ├── dashboard/                ← Widgets du dashboard
│   ├── forms/                    ← Formulaires
│   └── providers/                ← React Query Provider
├── lib/
│   ├── supabase/                 ← Clients Supabase
│   └── utils/                    ← Helpers (currency, date)
├── store/
│   └── app.store.ts              ← État global (Zustand)
├── types/
│   └── database.ts               ← Types TypeScript
└── supabase/
    └── migrations/
        └── 001_initial.sql       ← Script SQL à exécuter
```

---

## ✅ Checklist de vérification

- [ ] Node.js installé (v18+)
- [ ] Fichier `.env.local` présent avec les bonnes clés
- [ ] Migration SQL exécutée dans Supabase SQL Editor
- [ ] URL `http://localhost:3000` ajoutée dans Supabase Auth
- [ ] Dossiers `[id]` renommés correctement
- [ ] Layouts copiés dans chaque dossier de page
- [ ] `npm install` exécuté sans erreur
- [ ] `npm run dev` fonctionne
- [ ] Compte créé et connexion réussie

---

*BudgetOS v0.1.0 — Généré le Mai 2026*
