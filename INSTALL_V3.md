# BudgetOS V3 — Guide d'installation (Windows)

> Ce guide suppose que la V1 et la V2 sont déjà installées et fonctionnelles.

---

## CE QUI EST NOUVEAU EN V3

| Module | Fonctionnalité |
|---|---|
| 🤖 Coach IA | Chat avec Claude qui connaît votre budget en temps réel |
| 🏦 Patrimoine | Suivi immobilier, actions, crypto, livrets avec PnL |
| 📊 Simulation | Emprunt, projection épargne, simulation retraite |
| 👨‍👩‍👧 Famille | Budget partagé avec code d'invitation |

---

## ÉTAPE 1 — Copier les fichiers V3

Décompressez `budgetos-v3.zip` et copiez **par-dessus** votre projet existant.

**Nouveaux dossiers créés :**
```
app/
  coach/          ← Coach IA (page + layout)
  patrimoine/     ← Gestion patrimoine (page + layout)
  simulation/     ← Simulateur financier (page + layout)
  famille/        ← Budget famille (page + layout)
  api/
    coach/        ← API Claude
    patrimoine/   ← API actifs
    famille/      ← API foyer
components/
  layout/
    Sidebar.tsx   ← Sidebar mise à jour avec liens V3
supabase/
  migrations/
    003_v3.sql    ← Nouvelles tables
```

---

## ÉTAPE 2 — Exécuter la migration SQL V3

1. Supabase Dashboard → **SQL Editor** → **New query**
2. Copiez le contenu de `supabase/migrations/003_v3.sql`
3. Cliquez **Run**
4. Vérifiez le message : `Migration V3 BudgetOS terminée !`

---

## ÉTAPE 3 — Obtenir une clé API Anthropic (Coach IA)

Le Coach IA nécessite une clé API Anthropic (Claude).

### 3.1 Créer un compte
1. Allez sur **https://console.anthropic.com**
2. Créez un compte (nécessite une carte bancaire pour la facturation)

### 3.2 Créer une clé API
1. Dashboard → **API Keys** → **Create Key**
2. Donnez-lui un nom : `BudgetOS`
3. Copiez la clé (commence par `sk-ant-...`)

### 3.3 Tarification Claude
- Les appels sont facturés à l'usage
- Claude Sonnet 4 : environ **0,003€ par message**
- Pour un usage normal (10-20 questions/mois) : **moins de 0,10€/mois**

### 3.4 Ajouter la clé dans `.env.local`
```
ANTHROPIC_API_KEY=sk-ant-VOTRE_CLE_ICI
```

> Sans cette clé, le Coach IA affichera une erreur mais les 3 autres modules fonctionnent normalement.

---

## ÉTAPE 4 — Relancer l'application

```powershell
npm run dev
```

Vous verrez dans la sidebar les 4 nouveaux liens sous **"Intelligence V3"** :
- 🤖 Coach IA
- 🏦 Patrimoine
- 📊 Simulation
- 👨‍👩‍👧 Famille

---

## GUIDE D'UTILISATION

### 🤖 Coach IA
1. Cliquez sur **Coach IA** dans la sidebar
2. Posez n'importe quelle question sur votre budget
3. Le coach connaît vos revenus, dépenses, objectifs et charges fixes en temps réel
4. Exemples de questions :
   - "Comment réduire mes dépenses ce mois ?"
   - "Combien puis-je épargner ?"
   - "Analyse mon budget et donne-moi 3 conseils"

### 🏦 Patrimoine
1. Cliquez sur **Patrimoine** → **Ajouter**
2. Choisissez le type : Immobilier, Actions, Crypto, Livret...
3. Pour la crypto (BTC, ETH...) : entrez le symbole et la quantité
4. La valeur actuelle est mise à jour manuellement (ou via les prix crypto en temps réel)
5. Le graphique en donut montre la répartition de votre patrimoine

### 📊 Simulation
3 onglets disponibles :

**Emprunt** : entrez le montant, taux et durée → mensualité + coût total + graphique d'amortissement. Si vous avez des données de budget, il indique si la mensualité est dans vos moyens (règle des 33%).

**Épargne** : projection de vos économies avec intérêts composés → visualisez la différence entre vos versements seuls et le capital avec rendement.

**Retraite** : simulez votre capital à la retraite selon votre âge, versements mensuels et rendement estimé.

### 👨‍👩‍👧 Famille
**Créer un foyer :**
1. Cliquez **Créer un foyer** → donnez-lui un nom
2. Un code à 8 caractères est généré automatiquement
3. Partagez ce code avec vos proches

**Rejoindre un foyer :**
1. Cliquez **Rejoindre avec un code**
2. Entrez le code partagé par l'admin

**Ajouter une dépense commune :**
1. Cliquez **Ajouter** dans la section dépenses
2. Choisissez la répartition : "Parts égales" ou "Payé par moi"
3. Chaque membre voit sa quote-part calculée automatiquement

---

## PROBLÈMES COURANTS

### "ANTHROPIC_API_KEY is not defined"
→ Vérifiez que la clé est dans `.env.local` (pas `.env`)
→ Redémarrez le serveur (`Ctrl+C` puis `npm run dev`)

### "Code d'invitation invalide" (Famille)
→ Le code est sensible à la casse (tout en minuscules)
→ Vérifiez qu'il fait exactement 8 caractères

### La page Patrimoine ne charge pas les prix crypto
→ L'API CoinGecko est publique mais limitée (30 req/min)
→ Attendez quelques secondes et rechargez

### Les nouvelles pages affichent une erreur 500
→ La migration SQL V3 n'a pas été exécutée
→ Réexécutez `003_v3.sql` dans Supabase SQL Editor

---

## CHECKLIST V3

- [ ] Fichiers V3 copiés dans le projet
- [ ] Migration `003_v3.sql` exécutée dans Supabase
- [ ] Clé Anthropic ajoutée dans `.env.local`
- [ ] `npm run dev` fonctionne sans erreur
- [ ] Sidebar affiche les 4 nouveaux liens
- [ ] Coach IA répond (tester une question)
- [ ] Patrimoine : ajouter un actif test
- [ ] Simulation : tester le simulateur emprunt
- [ ] Famille : créer un foyer test

---

*BudgetOS V3 — Mai 2026*
