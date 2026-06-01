"use client";

import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { getTags } from "@/lib/actions/tags";
import { cn } from "@/lib/utils";

interface TagFilterProps {
  value: string[];
  onChange: (ids: string[]) => void;
}

export function TagFilter({ value, onChange }: TagFilterProps) {
  const { data: tags = [] } = useQuery({ queryKey: ["tags"], queryFn: getTags });

  if (tags.length === 0) return null;

  const toggle = (id: string) => {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  };

  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className="text-xs text-muted-foreground">Tags :</span>
      {tags.map((tag) => {
        const active = value.includes(tag.id);
        return (
          <button key={tag.id} type="button" onClick={() => toggle(tag.id)}>
            <Badge
              variant={active ? "default" : "outline"}
              className={cn(
                "text-xs cursor-pointer transition-all h-5",
                !active && "text-muted-foreground"
              )}
              style={
                active
                  ? { background: tag.color, borderColor: tag.color }
                  : { borderColor: tag.color }
              }
            >
              {tag.name}
            </Badge>
          </button>
        );
      })}
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange([])}
          className="text-xs text-muted-foreground hover:text-foreground underline"
        >
          Effacer
        </button>
      )}
    </div>
  );
}
