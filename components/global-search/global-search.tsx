"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useDebounce } from "@/hooks/use-debounce";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Badge } from "@/components/ui/badge";
import { globalSearch, type SearchResult } from "@/lib/actions/search";
import {
  ArrowRight,
  Receipt,
  Repeat2,
  Target,
  Loader2,
} from "lucide-react";
import { formatCurrency } from "@/lib/utils";

const TYPE_CONFIG: Record<
  SearchResult["type"],
  { label: string; icon: React.ElementType; color: string }
> = {
  transaction: { label: "Transaction", icon: Receipt, color: "bg-blue-500/10 text-blue-600" },
  fixed_charge: { label: "Charge fixe", icon: Repeat2, color: "bg-orange-500/10 text-orange-600" },
  goal: { label: "Objectif", icon: Target, color: "bg-green-500/10 text-green-600" },
  subscription: { label: "Abonnement", icon: Repeat2, color: "bg-purple-500/10 text-purple-600" },
};

export function GlobalSearch() {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SearchResult[]>([]);
  const [loading, setLoading] = React.useState(false);
  const debouncedQuery = useDebounce(query, 300);
  const router = useRouter();

  // Cmd+K shortcut
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  // Search on debounced query
  React.useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    globalSearch(debouncedQuery)
      .then(setResults)
      .finally(() => setLoading(false));
  }, [debouncedQuery]);

  const handleSelect = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  // Group results by type
  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    if (!acc[r.type]) acc[r.type] = [];
    acc[r.type].push(r);
    return acc;
  }, {});

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput
        placeholder="Rechercher une transaction, charge, objectif…"
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {loading && (
          <div className="flex items-center justify-center py-6 text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
            <span className="text-sm">Recherche…</span>
          </div>
        )}

        {!loading && debouncedQuery.length >= 2 && results.length === 0 && (
          <CommandEmpty>Aucun résultat pour « {debouncedQuery} »</CommandEmpty>
        )}

        {!loading && debouncedQuery.length < 2 && (
          <CommandGroup heading="Raccourcis">
            <CommandItem onSelect={() => handleSelect("/expenses")}>
              <Receipt className="mr-2 h-4 w-4" />
              Dépenses
              <ArrowRight className="ml-auto h-3 w-3 opacity-40" />
            </CommandItem>
            <CommandItem onSelect={() => handleSelect("/fixed-charges")}>
              <Repeat2 className="mr-2 h-4 w-4" />
              Charges fixes
              <ArrowRight className="ml-auto h-3 w-3 opacity-40" />
            </CommandItem>
            <CommandItem onSelect={() => handleSelect("/goals")}>
              <Target className="mr-2 h-4 w-4" />
              Objectifs
              <ArrowRight className="ml-auto h-3 w-3 opacity-40" />
            </CommandItem>
          </CommandGroup>
        )}

        {Object.entries(grouped).map(([type, items], i) => {
          const config = TYPE_CONFIG[type as SearchResult["type"]];
          const Icon = config.icon;
          return (
            <React.Fragment key={type}>
              {i > 0 && <CommandSeparator />}
              <CommandGroup heading={config.label}>
                {items.map((item) => (
                  <CommandItem
                    key={item.id}
                    value={`${item.type}-${item.id}-${item.label}`}
                    onSelect={() => handleSelect(item.href)}
                    className="flex items-center gap-2"
                  >
                    <div className={`rounded-md p-1 ${config.color}`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="block truncate text-sm">{item.label}</span>
                      {item.sublabel && (
                        <span className="block truncate text-xs text-muted-foreground">
                          {item.sublabel}
                        </span>
                      )}
                    </div>
                    {item.amount !== undefined && (
                      <span className="text-sm font-medium tabular-nums">
                        {formatCurrency(item.amount)}
                      </span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </React.Fragment>
          );
        })}
      </CommandList>

      <div className="border-t px-3 py-2 flex items-center gap-3 text-xs text-muted-foreground">
        <span><kbd className="font-sans rounded bg-muted px-1.5 py-0.5">↑↓</kbd> naviguer</span>
        <span><kbd className="font-sans rounded bg-muted px-1.5 py-0.5">↵</kbd> ouvrir</span>
        <span><kbd className="font-sans rounded bg-muted px-1.5 py-0.5">Esc</kbd> fermer</span>
      </div>
    </CommandDialog>
  );
}

// Bouton trigger pour la sidebar/navbar
export function SearchTriggerButton() {
  const [, setOpen] = React.useState(false);

  React.useEffect(() => {
    // Listen for open event from GlobalSearch
  }, []);

  return (
    <button
      onClick={() => {
        const event = new KeyboardEvent("keydown", {
          key: "k",
          metaKey: true,
          bubbles: true,
        });
        document.dispatchEvent(event);
      }}
      className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted transition-colors w-full"
    >
      <Receipt className="h-3.5 w-3.5" />
      <span>Rechercher…</span>
      <kbd className="ml-auto font-sans text-xs rounded bg-background border px-1.5 py-0.5">
        ⌘K
      </kbd>
    </button>
  );
}
