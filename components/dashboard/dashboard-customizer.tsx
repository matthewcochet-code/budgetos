"use client";

import * as React from "react";
import {
  DndContext, closestCenter, PointerSensor,
  useSensor, useSensors, DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext, verticalListSortingStrategy,
  useSortable, arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { saveDashboardLayout, type DashboardLayout, type WidgetId } from "@/lib/actions/preferences";
import { WIDGET_REGISTRY } from "./widget-registry";
import { GripVertical, LayoutDashboard, X } from "lucide-react";
import { useToast } from "@/components/ui/toaster";

// ─── Toggle natif ────────────────────────────────────────────────────

function Toggle({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onPointerDown={(e) => e.stopPropagation()} // empêche le DnD de capturer le clic
      onClick={(e) => { e.stopPropagation(); onChange(); }}
      className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ${
        checked ? "bg-primary" : "bg-input"
      }`}
    >
      <span className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-background shadow-lg transition-transform duration-200 ${
        checked ? "translate-x-4" : "translate-x-0"
      }`} />
    </button>
  );
}

// ─── Ligne sortable ──────────────────────────────────────────────────

function SortableWidgetRow({ id, enabled, onToggle }: { id: WidgetId; enabled: boolean; onToggle: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const widget = WIDGET_REGISTRY[id];
  const Icon = widget.icon;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1 }}
      className="flex items-center gap-3 rounded-lg border bg-card px-3 py-2.5 select-none"
    >
      {/* Handle de drag uniquement sur cette icône */}
      <button
        {...attributes}
        {...listeners}
        type="button"
        className="text-muted-foreground hover:text-foreground cursor-grab active:cursor-grabbing touch-none"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div className="rounded-md bg-muted p-1.5">
          <Icon className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium">{widget.label}</p>
          <p className="text-xs text-muted-foreground truncate">{widget.description}</p>
        </div>
      </div>

      <Toggle checked={enabled} onChange={onToggle} />
    </div>
  );
}

// ─── Panel principal ─────────────────────────────────────────────────

interface DashboardCustomizerProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  initialLayout: DashboardLayout;
}

export function DashboardCustomizer({ open, onOpenChange, initialLayout }: DashboardCustomizerProps) {
  const [order, setOrder] = React.useState<WidgetId[]>(initialLayout.order);
  const [visible, setVisible] = React.useState<Set<WidgetId>>(new Set(initialLayout.widgets));
  const qc = useQueryClient();
  const { toast } = useToast();

  React.useEffect(() => {
    if (open) {
      setOrder(initialLayout.order);
      setVisible(new Set(initialLayout.widgets));
    }
  }, [open, initialLayout]);

  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onOpenChange(false); };
    if (open) document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [open, onOpenChange]);

  // DnD — PointerSensor avec distance minimale pour ne pas bloquer les clics
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const handleDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (over && active.id !== over.id) {
      setOrder((prev) => arrayMove(
        prev,
        prev.indexOf(active.id as WidgetId),
        prev.indexOf(over.id as WidgetId)
      ));
    }
  };

  const toggleWidget = (id: WidgetId) => {
    setVisible((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const { mutate: save, isPending } = useMutation({
    mutationFn: saveDashboardLayout,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dashboard-layout"] });
      onOpenChange(false);
      toast({ title: "Dashboard mis à jour" });
    },
    onError: (err) => {
      console.error("saveDashboardLayout error:", err);
      toast({ title: "Erreur lors de la sauvegarde", variant: "destructive" });
    },
  });

  const handleSave = () => {
    save({ widgets: [...visible], order: [...order] });
  };

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
        onClick={() => onOpenChange(false)}
      />

      {/* Panel */}
      <div className="fixed right-0 top-0 z-50 h-full w-[380px] flex flex-col bg-background border-l shadow-xl">

        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div className="flex items-center gap-2">
            <LayoutDashboard className="h-4 w-4" />
            <h2 className="font-semibold text-sm">Personnaliser le dashboard</h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-md p-1 hover:bg-muted transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="px-6 py-3 text-sm text-muted-foreground border-b">
          Activez, désactivez et réordonnez les widgets.
        </p>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={order} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {order.map((id) => (
                  <SortableWidgetRow
                    key={id}
                    id={id}
                    enabled={visible.has(id)}
                    onToggle={() => toggleWidget(id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>

        <div className="border-t px-6 py-4 flex gap-2">
          <Button className="flex-1" onClick={handleSave} disabled={isPending}>
            {isPending ? "Enregistrement…" : "Enregistrer"}
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
        </div>
      </div>
    </>
  );
}