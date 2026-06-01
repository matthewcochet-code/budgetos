'use client'
import { useState, useRef, useEffect } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils/cn'

// ── Source unique des catégories pour toute l'app ────────────────────────────
export const ALL_CATEGORIES = [
  { value: 'Alimentation',    icon: '🛒', color: '#10b981' },
  { value: 'Transport',       icon: '🚗', color: '#3b82f6' },
  { value: 'Logement',        icon: '🏠', color: '#f59e0b' },
  { value: 'Restaurants',     icon: '🍽️', color: '#ef4444' },
  { value: 'Abonnements',     icon: '📺', color: '#8b5cf6' },
  { value: 'Loisirs',         icon: '🎮', color: '#ec4899' },
  { value: 'Santé',           icon: '💊', color: '#14b8a6' },
  { value: 'Vêtements',       icon: '👗', color: '#f97316' },
  { value: 'Éducation',       icon: '📚', color: '#6366f1' },
  { value: 'Frais bancaires', icon: '🏦', color: '#64748b' },
  { value: 'Virements',       icon: '💸', color: '#0ea5e9' },
  { value: 'Épargne',         icon: '💰', color: '#22c55e' },
  { value: 'Autre',           icon: '➕', color: '#94a3b8' },
]

// Helper pour trouver la config d'une catégorie (avec fallback)
export function getCategoryConfig(value: string) {
  return ALL_CATEGORIES.find(c => c.value === value)
    ?? { value, icon: '➕', color: '#94a3b8' }
}

interface Props {
  value: string
  onChange: (category: string) => void
  loading?: boolean
  compact?: boolean
}

export function CategorySelector({ value, onChange, loading, compact = false }: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const current = getCategoryConfig(value)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        disabled={loading}
        onClick={() => setOpen(o => !o)}
        className={cn(
          'flex items-center gap-1.5 rounded-full border transition-all',
          'hover:border-primary/50 hover:bg-primary/5',
          'focus:outline-none focus:ring-2 focus:ring-primary/30',
          loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
          compact
            ? 'px-2 py-0.5 text-[11px] border-border/60 bg-secondary/60'
            : 'px-3 py-1.5 text-xs border-border bg-secondary'
        )}
        style={{ borderColor: open ? current.color : undefined }}
      >
        <span>{current.icon}</span>
        <span className="font-medium" style={{ color: current.color }}>{current.value}</span>
        <ChevronDown className={cn('w-3 h-3 text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="absolute z-50 top-full mt-1.5 left-0 w-52 bg-background border border-border rounded-xl shadow-xl py-1.5 overflow-hidden">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-3 py-1.5">
            Choisir une catégorie
          </p>
          <div className="max-h-64 overflow-y-auto">
            {ALL_CATEGORIES.map(cat => (
              <button
                key={cat.value}
                type="button"
                onClick={() => { onChange(cat.value); setOpen(false) }}
                className="w-full flex items-center gap-2.5 px-3 py-2 hover:bg-secondary transition-colors text-left"
              >
                <span className="text-base w-5 text-center">{cat.icon}</span>
                <span className="text-sm flex-1" style={{ color: cat.color }}>{cat.value}</span>
                {cat.value === value && (
                  <Check className="w-3.5 h-3.5 ml-auto shrink-0" style={{ color: cat.color }} />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
