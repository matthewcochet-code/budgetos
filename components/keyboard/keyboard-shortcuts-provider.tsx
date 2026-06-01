"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

export type ShortcutHandler = {
  key: string;
  meta?: boolean;
  ctrl?: boolean;
  description: string;
  action: () => void;
};

const ShortcutsContext = React.createContext<{
  shortcuts: ShortcutHandler[];
  register: (s: ShortcutHandler) => void;
  unregister: (key: string) => void;
}>({
  shortcuts: [],
  register: () => {},
  unregister: () => {},
});

export function KeyboardShortcutsProvider({
  children,
  onMonthPrev,
  onMonthNext,
  onNewExpense,
}: {
  children: React.ReactNode;
  onMonthPrev?: () => void;
  onMonthNext?: () => void;
  onNewExpense?: () => void;
}) {
  const [shortcuts, setShortcuts] = React.useState<ShortcutHandler[]>([]);
  const router = useRouter();

  const register = React.useCallback((s: ShortcutHandler) => {
    setShortcuts((prev) => [...prev.filter((x) => x.key !== s.key), s]);
  }, []);

  const unregister = React.useCallback((key: string) => {
    setShortcuts((prev) => prev.filter((x) => x.key !== key));
  }, []);

  // Global keyboard listener
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Skip if typing in an input
      const target = e.target as HTMLElement;
      const isEditing =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      // Cmd+K → search (always, even in inputs)
      if ((e.metaKey || e.ctrlKey) && e.key === "k") return; // handled in GlobalSearch

      if (isEditing) return;

      // N → new expense
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        onNewExpense?.();
        return;
      }

      // ← → month navigation
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        onMonthPrev?.();
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        onMonthNext?.();
        return;
      }

      // ? → shortcuts help
      if (e.key === "?") {
        router.push("/shortcuts");
      }

      // Registered shortcuts
      for (const s of shortcuts) {
        const metaMatch = s.meta ? e.metaKey || e.ctrlKey : true;
        const ctrlMatch = s.ctrl ? e.ctrlKey : true;
        if (e.key === s.key && metaMatch && ctrlMatch) {
          e.preventDefault();
          s.action();
        }
      }
    };

    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [shortcuts, onMonthPrev, onMonthNext, onNewExpense, router]);

  return (
    <ShortcutsContext.Provider value={{ shortcuts, register, unregister }}>
      {children}
    </ShortcutsContext.Provider>
  );
}

export const useKeyboardShortcuts = () => React.useContext(ShortcutsContext);
