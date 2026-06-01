'use client'
import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDateShort } from '@/lib/utils/date'
import { getCategoryConfig } from '@/components/forms/CategorySelector'
import { ChevronRight, ChevronLeft, X } from 'lucide-react'
import type { MonthlyExpense } from '@/types/database'

interface Category { category: string; total: number; color: string; icon: string }

interface Props {
  categories: Category[]
  total: number
  expenses: MonthlyExpense[]
}

const SOURCE_LABELS: Record<string, { label: string; bg: string; color: string }> = {
  fixed_charge:   { label: 'Charge fixe', bg: 'bg-blue-50',   color: 'text-blue-600' },
  import:         { label: 'Import',      bg: 'bg-orange-50', color: 'text-orange-600' },
  recurring_rule: { label: 'Récurrent',   bg: 'bg-purple-50', color: 'text-purple-600' },
}

export function CategoryBreakdown({ categories, total, expenses }: Props) {
  const [selected, setSelected] = useState<string | null>(null)

  // Utilise getCategoryConfig pour avoir icônes et couleurs cohérentes
  const data = categories.map(c => {
    const cfg = getCategoryConfig(c.category)
    return { name: c.category, value: c.total, color: cfg.color, icon: cfg.icon }
  })

  const categoryExpenses = selected
    ? expenses
        .filter(e => (e.category_id ?? 'Autre') === selected)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    : []

  const selectedData = data.find(d => d.name === selected)
  const selectedPct  = total > 0 && selectedData
    ? Math.round((selectedData.value / total) * 100)
    : 0

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center justify-between">
          Répartition
          {selected && (
            <button
              onClick={() => setSelected(null)}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground font-normal transition-colors"
            >
              <ChevronLeft className="w-3 h-3" /> Retour
            </button>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col overflow-hidden p-0">
        {data.length === 0 ? (
          <div className="flex items-center justify-center flex-1 text-muted-foreground text-sm p-6">
            Aucune dépense ce mois
          </div>

        ) : !selected ? (
          /* ── Vue principale : donut + liste ─────────────────────────────── */
          <div className="px-4 pb-4">
            <ResponsiveContainer width="100%" height={140}>
              <PieChart>
                <Pie
                  data={data}
                  cx="50%" cy="50%"
                  innerRadius={42} outerRadius={65}
                  paddingAngle={2} dataKey="value"
                  onClick={d => setSelected(d.name)}
                  style={{ cursor: 'pointer' }}
                >
                  {data.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>

            <div className="space-y-0.5 mt-1">
              {data.map(item => {
                const pct   = total > 0 ? Math.round((item.value / total) * 100) : 0
                const count = expenses.filter(e => (e.category_id ?? 'Autre') === item.name).length
                return (
                  <button
                    key={item.name}
                    onClick={() => setSelected(item.name)}
                    className="w-full flex items-center justify-between text-xs py-1.5 px-2 rounded-lg hover:bg-secondary transition-colors group"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-2 h-2 rounded-full shrink-0" style={{ background: item.color }} />
                      <span className="text-muted-foreground truncate">{item.icon} {item.name}</span>
                      <span className="text-[10px] text-muted-foreground/50 shrink-0">({count})</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      <span className="text-muted-foreground">{pct}%</span>
                      <span className="font-semibold text-foreground">{formatCurrency(item.value)}</span>
                      <ChevronRight className="w-3 h-3 text-muted-foreground/40 group-hover:text-muted-foreground transition-colors" />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

        ) : (
          /* ── Vue détail : transactions de la catégorie ───────────────────── */
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* En-tête catégorie */}
            <div
              className="flex items-center justify-between px-4 py-3 border-b border-border"
              style={{ borderLeft: `3px solid ${selectedData?.color}` }}
            >
              <div className="flex items-center gap-2">
                <span className="text-lg">{selectedData?.icon}</span>
                <div>
                  <p className="text-sm font-semibold">{selected}</p>
                  <p className="text-xs text-muted-foreground">
                    {categoryExpenses.length} opération{categoryExpenses.length > 1 ? 's' : ''} · {selectedPct}% du total
                  </p>
                </div>
              </div>
              <span className="text-base font-bold" style={{ color: selectedData?.color }}>
                {formatCurrency(selectedData?.value ?? 0)}
              </span>
            </div>

            {/* Liste transactions */}
            <div className="flex-1 overflow-y-auto px-4 py-2">
              {categoryExpenses.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">Aucune opération</p>
              ) : (
                <div className="divide-y divide-border/60">
                  {categoryExpenses.map(exp => {
                    const src = SOURCE_LABELS[exp.source ?? 'manual']
                    return (
                      <div key={exp.id} className="flex items-center justify-between py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium truncate" title={exp.name}>
                            {exp.name}
                          </p>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-[10px] text-muted-foreground">
                              {formatDateShort(exp.date)}
                            </span>
                            {src && (
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${src.bg} ${src.color}`}>
                                {src.label}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-xs font-semibold text-expense ml-3 shrink-0">
                          -{formatCurrency(Number(exp.amount))}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
