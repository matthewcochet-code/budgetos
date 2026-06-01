"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/store/app.store";

interface Options {
  onNewExpense?: () => void;
}

export function useKeyboardShortcuts(options: Options = {}) {
  const router = useRouter();
  const { currentYear, currentMonth, setCurrentPeriod } = useAppStore();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isEditing =
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable;

      if (isEditing) return;

      switch (e.key) {
        case "n":
        case "N":
          e.preventDefault();
          options.onNewExpense?.();
          break;

        case "ArrowLeft":
          e.preventDefault();
          if (currentMonth === 1) setCurrentPeriod(currentYear - 1, 12);
          else setCurrentPeriod(currentYear, currentMonth - 1);
          break;

        case "ArrowRight":
          e.preventDefault();
          if (currentMonth === 12) setCurrentPeriod(currentYear + 1, 1);
          else setCurrentPeriod(currentYear, currentMonth + 1);
          break;

        case "?":
          router.push("/shortcuts");
          break;
      }
    };

    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [currentYear, currentMonth, options.onNewExpense]);
}