// app/(dashboard)/shortcuts/page.tsx

const SHORTCUTS = [
  {
    category: "Navigation",
    items: [
      { keys: ["⌘", "K"], description: "Ouvrir la recherche globale" },
      { keys: ["←"], description: "Mois précédent" },
      { keys: ["→"], description: "Mois suivant" },
      { keys: ["?"], description: "Afficher cette page" },
    ],
  },
  {
    category: "Actions",
    items: [
      { keys: ["N"], description: "Nouvelle dépense" },
    ],
  },
];

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex items-center justify-center rounded border border-border bg-muted px-2 py-0.5 font-mono text-sm font-medium shadow-sm min-w-[2rem]">
      {children}
    </kbd>
  );
}

export default function ShortcutsPage() {
  return (
    <div className="max-w-lg mx-auto py-12 px-4">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Raccourcis clavier</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Naviguez plus vite dans BudgetOS
        </p>
      </div>

      <div className="space-y-8">
        {SHORTCUTS.map((section) => (
          <div key={section.category}>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">
              {section.category}
            </h2>
            <div className="rounded-xl border divide-y">
              {section.items.map((item) => (
                <div
                  key={item.description}
                  className="flex items-center justify-between px-4 py-3"
                >
                  <span className="text-sm">{item.description}</span>
                  <div className="flex items-center gap-1">
                    {item.keys.map((k) => (
                      <Kbd key={k}>{k}</Kbd>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
