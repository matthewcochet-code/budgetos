"use client";

import { useState } from "react";
import { DashboardCustomizer } from "@/components/dashboard/dashboard-customizer";
import { Button } from "@/components/ui/button";
import { Settings2 } from "lucide-react";
import type { DashboardLayout } from "@/lib/actions/preferences";

export function DashboardCustomizeButton({ 
  initialLayout 
}: { 
  initialLayout: DashboardLayout 
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button 
        variant="outline" 
        size="sm" 
        className="gap-2" 
        onClick={() => setOpen(true)}
      >
        <Settings2 className="h-3.5 w-3.5" />
        Personnaliser
      </Button>

      <DashboardCustomizer 
        open={open} 
        onOpenChange={setOpen} 
        initialLayout={initialLayout} 
      />
    </>
  );
}