"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { exportTransactions } from "@/lib/actions/export";
import { Download, FileSpreadsheet, FileText, Loader2, ChevronDown } from "lucide-react";
import { useToast } from "@/components/ui/toaster";

interface ExportButtonProps {
  month: string; // format "2024-01"
}

export function ExportButton({ month }: ExportButtonProps) {
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState<"csv" | "excel" | null>(null);
  const { toast } = useToast();
  const ref = React.useRef<HTMLDivElement>(null);

  // Fermer le menu si clic extérieur
  React.useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleExport = async (format: "csv" | "excel") => {
    setOpen(false);
    setLoading(format);
    try {
      const { data, filename, mimeType } = await exportTransactions(month, format);
      const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
      const blob  = new Blob([bytes], { type: mimeType });
      const url   = URL.createObjectURL(blob);
      const a     = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: `Export ${format.toUpperCase()} téléchargé` });
    } catch {
      toast({ title: "Erreur lors de l'export", variant: "destructive" });
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <Button
        variant="outline"
        size="sm"
        disabled={!!loading}
        onClick={() => setOpen((v) => !v)}
        className="gap-1.5"
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Download className="w-3.5 h-3.5" />
        )}
        Exporter
        <ChevronDown className="w-3 h-3 opacity-60" />
      </Button>

      {open && (
        <div className="absolute right-0 mt-1 w-44 rounded-lg border bg-popover shadow-md z-50 overflow-hidden">
          <button
            onClick={() => handleExport("csv")}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-muted transition-colors"
          >
            <FileText className="h-4 w-4 text-muted-foreground" />
            Export CSV
          </button>
          <button
            onClick={() => handleExport("excel")}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm hover:bg-muted transition-colors"
          >
            <FileSpreadsheet className="h-4 w-4 text-green-600" />
            Export Excel (.xlsx)
          </button>
        </div>
      )}
    </div>
  );
}