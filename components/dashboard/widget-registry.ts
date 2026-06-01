import { Wallet, TrendingUp, Heart, PiggyBank, Repeat2, Target } from "lucide-react";
import type { WidgetId } from "@/lib/actions/preferences";

export const WIDGET_REGISTRY: Record<WidgetId, {
  id: WidgetId;
  label: string;
  description: string;
  icon: React.ElementType;
  defaultSize: "sm" | "md" | "lg";
}> = {
  balance:      { id: "balance",       label: "Solde",           description: "Solde mensuel et progression",       icon: Wallet,    defaultSize: "md" },
  cashflow:     { id: "cashflow",      label: "Cashflow",        description: "Revenus vs dépenses sur 6 mois",     icon: TrendingUp, defaultSize: "lg" },
  health_score: { id: "health_score",  label: "Score de santé",  description: "Santé financière globale /100",      icon: Heart,     defaultSize: "sm" },
  savings:      { id: "savings",       label: "Épargne",         description: "Taux et montant épargné",            icon: PiggyBank, defaultSize: "sm" },
  subscriptions:{ id: "subscriptions", label: "Abonnements",     description: "Coût mensuel des abonnements",       icon: Repeat2,   defaultSize: "sm" },
  goals:        { id: "goals",         label: "Objectifs",       description: "Progression des objectifs d'épargne",icon: Target,    defaultSize: "md" },
};