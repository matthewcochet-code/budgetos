# Catégorie 3 — Intégration

## 1. Dépendances à installer

```bash
npm install cmdk @dnd-kit/core @dnd-kit/sortable @dnd-kit/utilities
```

> `cmdk` est déjà inclus dans shadcn/ui si vous avez `CommandDialog`.
> Vérifiez avec : `npx shadcn@latest add command`

---

## 2. Migration Prisma

Copier le contenu de `prisma/schema-cat3-additions.prisma` dans votre `schema.prisma`
puis ajouter les relations manquantes sur `Transaction` et `User`.

```bash
npx prisma migrate dev --name cat3_tags_preferences
```

---

## 3. GlobalSearch — intégration layout

Dans votre `app/layout.tsx` ou le layout dashboard :

```tsx
import { GlobalSearch } from "@/components/global-search/global-search";

// Dans le <body> ou le layout root :
<GlobalSearch />
```

Dans la sidebar, ajouter le bouton trigger :

```tsx
import { SearchTriggerButton } from "@/components/global-search/global-search";

<SearchTriggerButton />
```

---

## 4. TagSelect — intégration formulaire transaction

Dans votre formulaire de création/édition de transaction :

```tsx
import { TagSelect } from "@/components/tags/tag-select";

// Dans le form (react-hook-form) :
<Controller
  name="tagIds"
  control={form.control}
  defaultValue={[]}
  render={({ field }) => (
    <TagSelect value={field.value} onChange={field.onChange} />
  )}
/>
```

Après soumission du formulaire, appeler :

```ts
await setTransactionTags(transactionId, tagIds);
```

---

## 5. TagFilter — intégration page /expenses

```tsx
const [activeTags, setActiveTags] = useState<string[]>([]);

// Dans le header de la page :
<TagFilter value={activeTags} onChange={setActiveTags} />

// Dans la query de transactions, ajouter le filtre :
// where: { tags: activeTags.length > 0 ? { some: { tagId: { in: activeTags } } } : undefined }
```

---

## 6. Dashboard personnalisable

Remplacer votre page dashboard actuelle par `app/(dashboard)/dashboard/page.tsx`.

Dans `dashboard-client.tsx`, remplacer les `<WidgetPlaceholder />` par vos vrais composants widget existants.

Le mapping suggéré :

| WidgetId         | Composant existant        |
|------------------|---------------------------|
| `balance`        | `<BalanceWidget />`       |
| `cashflow`       | `<CashflowChart />`       |
| `health_score`   | `<HealthScoreWidget />`   |
| `savings`        | `<SavingsWidget />`       |
| `subscriptions`  | `<SubscriptionsWidget />` |
| `goals`          | `<GoalsWidget />`         |

---

## Structure des fichiers générés

```
lib/actions/
  tags.ts           → CRUD tags + setTransactionTags
  search.ts         → globalSearch()
  preferences.ts    → getDashboardLayout / saveDashboardLayout

hooks/
  use-debounce.ts

components/
  global-search/
    global-search.tsx     → CommandDialog + SearchTriggerButton
  tags/
    tag-select.tsx        → Multi-select avec création inline
    tag-filter.tsx        → Filtre par tags pour /expenses
  dashboard/
    widget-registry.ts    → Config des 6 widgets
    dashboard-customizer.tsx → Sheet dnd-kit

app/(dashboard)/dashboard/
  page.tsx                → Server component (fetch layout)
  dashboard-client.tsx    → Client avec grille + bouton personnaliser
```
