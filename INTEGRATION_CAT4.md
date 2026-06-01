# Catégorie 4 — Intégration

## 1. Dépendances

```bash
npm install xlsx next-themes
```

---

## 2. Dark mode — setup

### app/layout.tsx
```tsx
import { ThemeProvider } from "@/components/theme/theme-provider";

export default function RootLayout({ children }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
```

### globals.css
Copier le contenu de `styles/dark-mode-tokens.css` dans votre `globals.css` existant (section `:root` et `.dark`).

### ThemeToggle — dans la sidebar ou navbar
```tsx
import { ThemeToggle } from "@/components/theme/theme-toggle";

// Dans votre Sidebar ou Header :
<ThemeToggle />
```

---

## 3. Export CSV/Excel

### Dans `/expenses` et `/history`
```tsx
import { ExportButton } from "@/components/export/export-button";

// month = état actif du mois, ex: "2024-01"
<ExportButton month={activeMonth} />
```

L'action server `exportTransactions` renvoie un base64 → le composant trigger un téléchargement natif sans API route.

---

## 4. Raccourcis clavier

### app/(dashboard)/layout.tsx

```tsx
"use client";
import { KeyboardShortcutsProvider } from "@/components/keyboard/keyboard-shortcuts-provider";

export default function DashboardLayout({ children }) {
  const [, setMonth] = useActiveMonth(); // votre hook existant
  const [newExpenseOpen, setNewExpenseOpen] = useState(false);

  return (
    <KeyboardShortcutsProvider
      onMonthPrev={() => setMonth((m) => subMonths(m, 1))}
      onMonthNext={() => setMonth((m) => addMonths(m, 1))}
      onNewExpense={() => setNewExpenseOpen(true)}
    >
      {children}
      <NewExpenseDialog open={newExpenseOpen} onOpenChange={setNewExpenseOpen} />
    </KeyboardShortcutsProvider>
  );
}
```

### Page /shortcuts
Déjà prête dans `app/(dashboard)/shortcuts/page.tsx`, ajouter un lien dans la sidebar :

```tsx
<Link href="/shortcuts">
  <Keyboard className="h-4 w-4" />
  Raccourcis
  <kbd className="ml-auto text-xs">?</kbd>
</Link>
```

---

## Structure des fichiers générés (Cat 4)

```
lib/actions/
  export.ts                    → exportTransactions(month, format)

components/
  export/
    export-button.tsx          → Dropdown CSV / Excel
  theme/
    theme-provider.tsx         → next-themes wrapper
    theme-toggle.tsx           → Bouton Light/Dark/System
  keyboard/
    keyboard-shortcuts-provider.tsx  → Provider global + listener

styles/
  dark-mode-tokens.css         → CSS variables :root + .dark

app/(dashboard)/
  shortcuts/page.tsx           → Page aide raccourcis
```

---

## Récap raccourcis implémentés

| Raccourci | Action |
|-----------|--------|
| `⌘K` / `Ctrl+K` | Recherche globale |
| `N` | Nouvelle dépense |
| `←` | Mois précédent |
| `→` | Mois suivant |
| `?` | Page aide raccourcis |
