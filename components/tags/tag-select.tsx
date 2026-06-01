"use client";

import * as React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { getTags, createTag } from "@/lib/actions/tags";
import { Tag, Plus, X, Check } from "lucide-react";

const TAG_COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444",
  "#f97316", "#eab308", "#22c55e", "#14b8a6",
  "#3b82f6", "#64748b",
];

interface TagSelectProps {
  value: string[];
  onChange: (ids: string[]) => void;
  className?: string;
}

export function TagSelect({ value, onChange, className }: TagSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [newTagName, setNewTagName] = React.useState("");
  const [newTagColor, setNewTagColor] = React.useState(TAG_COLORS[0]);
  const [creating, setCreating] = React.useState(false);
  const qc = useQueryClient();

  const { data: tags = [] } = useQuery({
    queryKey: ["tags"],
    queryFn: getTags,
  });

  const { mutate: addTag, isPending } = useMutation({
    mutationFn: createTag,
    onSuccess: (tag) => {
      qc.invalidateQueries({ queryKey: ["tags"] });
      onChange([...value, tag.id]);
      setNewTagName("");
      setCreating(false);
    },
  });

  const toggle = (id: string) => {
    onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  };

  const selectedTags = tags.filter((t) => value.includes(t.id));

  return (
    <div className={cn("flex flex-wrap gap-1.5 items-center", className)}>
      {selectedTags.map((tag) => (
        <Badge
          key={tag.id}
          variant="outline"
          className="gap-1 pl-2 pr-1 h-6 text-xs font-normal"
          style={{ borderColor: tag.color, color: tag.color }}
        >
          {tag.name}
          <button
            type="button"
            onClick={() => toggle(tag.id)}
            className="rounded hover:bg-muted ml-0.5"
          >
            <X className="h-3 w-3" />
          </button>
        </Badge>
      ))}

      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 px-2 text-xs gap-1 text-muted-foreground"
          >
            <Tag className="h-3 w-3" />
            Tags
          </Button>
        </PopoverTrigger>

        <PopoverContent className="w-60 p-2" align="start">
          <div className="space-y-1 max-h-48 overflow-y-auto mb-2">
            {tags.length === 0 && (
              <p className="text-xs text-muted-foreground py-2 text-center">
                Aucun tag — créez le premier
              </p>
            )}
            {tags.map((tag) => {
              const selected = value.includes(tag.id);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggle(tag.id)}
                  className="flex items-center gap-2 w-full rounded-md px-2 py-1.5 text-sm hover:bg-muted transition-colors"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ background: tag.color }}
                  />
                  <span className="flex-1 text-left truncate">{tag.name}</span>
                  {selected && <Check className="h-3.5 w-3.5 text-primary" />}
                </button>
              );
            })}
          </div>

          <div className="border-t pt-2">
            {!creating ? (
              <button
                type="button"
                onClick={() => setCreating(true)}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground w-full px-2 py-1"
              >
                <Plus className="h-3 w-3" />
                Nouveau tag
              </button>
            ) : (
              <div className="space-y-2">
                <Input
                  autoFocus
                  placeholder="Nom du tag…"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                  className="h-7 text-xs"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newTagName.trim()) {
                      addTag({ name: newTagName.trim(), color: newTagColor });
                    }
                    if (e.key === "Escape") setCreating(false);
                  }}
                />
                <div className="flex gap-1 flex-wrap">
                  {TAG_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewTagColor(c)}
                      className={cn(
                        "h-5 w-5 rounded-full transition-transform",
                        newTagColor === c && "ring-2 ring-offset-1 ring-foreground scale-110"
                      )}
                      style={{ background: c }}
                    />
                  ))}
                </div>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    className="h-6 text-xs flex-1"
                    disabled={!newTagName.trim() || isPending}
                    onClick={() => addTag({ name: newTagName.trim(), color: newTagColor })}
                  >
                    Créer
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 text-xs"
                    onClick={() => setCreating(false)}
                  >
                    Annuler
                  </Button>
                </div>
              </div>
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
