'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAppStore } from '@/store/app.store'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from 'recharts'
import { formatCurrency, formatCurrencyShort } from '@/lib/utils/currency'
import { formatDateShort } from '@/lib/utils/date'
import { getCategoryConfig } from '@/components/forms/CategorySelector'
import { TrendingUp, TrendingDown, Minus, ChevronRight, ChevronLeft, X } from 'lucide-react'

export default function AnalyticsPage() {
  const { currentYear, currentMonth } = useAppStore()
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null)

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', currentYear, currentMonth],
    queryFn: async () => {
      const res = await fetch(
        '/api/analytics/dashboard?year=' + currentYear + '&month=' + currentMonth
      )
      return res.json()
    },
  })

  const trend        = data?.monthlyTrend ?? []
  const categories   = data?.expensesByCategory ?? []
  const allExpenses  = data?.allExpenses ?? []
  const totalExpenses = data?.totalExpenses ?? 0
  const totalIncome   = data?.totalIncome ?? 0
  const balance       = data?.balance ?? 0
  const savingsRate   = data?.savingsRate ?? 0

  // Tendance vs mois précédent
  const prev = trend[trend.length - 2]
  const curr = trend[trend.length - 1]
  const expenseTrend = prev && curr && prev.expenses > 0
    ? ((curr.expenses - prev.expenses) / prev.expenses) * 100
    : 0

  // Dépenses de la catégorie sélectionnée
  const categoryExpenses = selectedCategory
    ? allExpenses
        .filter((e: any) => (e.category_id ?? 'Autre') === selectedCategory)
        .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
    : []

  const selectedCat = categories.find((c: any) => c.category === selectedCategory)
  const selectedCfg = selectedCategory ? getCategoryConfig(selectedCategory) : null

  return (
    <div className="flex flex-col h-full">
      <Header title="Analytique" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Résumé */}
        <div className="grid grid-cols-4 gap-4">
          {[
            { label: 'Revenus',      value: formatCurrency(totalIncome),   color: 'text-income' },
            { label: 'Dépenses',     value: formatCurrency(totalExpenses),  color: 'text-expense' },
            { label: 'Solde',        value: formatCurrency(balance),        color: balance >= 0 ? 'text-income' : 'text-expense' },
            { label: 'Taux épargne', value: savingsRate.toFixed(1) + '%',   color: 'text-saving' },
          ].map(({ label, value, color }) => (
            <Card key={label} className="p-4">
              <p className="text-xs text-muted-foreground mb-1">{label}</p>
              <p className={'text-xl font-bold ' + color}>{value}</p>
            </Card>
          ))}
        </div>

        {/* Tendance vs mois précédent */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              {expenseTrend > 5
                ? <TrendingUp className="w-4 h-4 text-expense" />
                : expenseTrend < -5
                  ? <TrendingDown className="w-4 h-4 text-income" />
                  : <Minus className="w-4 h-4 text-muted-foreground" />}
              Tendance dépenses vs mois précédent
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-8" /> : (
              <div className="flex items-center gap-3">
                <span className={'text-2xl font-bold ' + (expenseTrend > 0 ? 'text-expense' : 'text-income')}>
                  {expenseTrend > 0 ? '+' : ''}{expenseTrend.toFixed(1)}%
                </span>
                <span className="text-sm text-muted-foreground">
                  {expenseTrend > 5
                    ? 'Vos dépenses ont augmenté ce mois-ci'
                    : expenseTrend < -5
                      ? 'Bravo ! Vos dépenses ont baissé ce mois-ci'
                      : 'Vos dépenses sont stables'}
                </span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Graphique 6 mois */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Revenus vs Dépenses — 6 mois</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-64" /> : (
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={trend} barSize={28}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tickFormatter={formatCurrencyShort}
                    tick={{ fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={70}
                  />
                  <Tooltip formatter={(v: number) => formatCurrency(v)} />
                  <Legend formatter={v => v === 'income' ? 'Revenus' : 'Dépenses'} />
                  <Bar dataKey="income"   name="income"   fill="#10b981" radius={[4,4,0,0]} />
                  <Bar dataKey="expenses" name="expenses" fill="#ef4444" radius={[4,4,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Catégories cliquables + détail transactions */}
        <div className="grid grid-cols-2 gap-6">

          {/* Liste catégories */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                Dépenses par catégorie
                {selectedCategory && (
                  <span className="ml-2 text-xs text-muted-foreground font-normal">
                    — cliquez pour changer
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? <Skeleton className="h-40" /> : categories.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">Aucune dépense ce mois</p>
              ) : (
                <div className="space-y-1">
                  {categories.map((cat: any) => {
                    const cfg   = getCategoryConfig(cat.category)
                    const pct   = totalExpenses > 0 ? Math.round((cat.total / totalExpenses) * 100) : 0
                    const count = allExpenses.filter((e: any) => (e.category_id ?? 'Autre') === cat.category).length
                    const isActive = selectedCategory === cat.category

                    return (
                      <button
                        key={cat.category}
                        onClick={() =>
                          setSelectedCategory(prev =>
                            prev === cat.category ? null : cat.category
                          )
                        }
                        className={
                          'w-full rounded-xl p-3 transition-all text-left border ' +
                          (isActive
                            ? 'border-primary/30 bg-primary/5'
                            : 'border-transparent hover:bg-secondary hover:border-border')
                        }
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-base">{cfg.icon}</span>
                            <span className="text-sm font-medium" style={{ color: cfg.color }}>
                              {cat.category}
                            </span>
                            <span className="text-[10px] text-muted-foreground">({count})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">{pct}%</span>
                            <span className="text-sm font-bold">{formatCurrency(cat.total)}</span>
                            <ChevronRight
                              className={
                                'w-4 h-4 transition-transform ' +
                                (isActive ? 'rotate-90 text-primary' : 'text-muted-foreground/40')
                              }
                            />
                          </div>
                        </div>
                        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{ width: pct + '%', background: cfg.color }}
                          />
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Détail des transactions de la catégorie */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center justify-between">
                {selectedCategory && selectedCfg ? (
                  <span className="flex items-center gap-2">
                    <span>{selectedCfg.icon}</span>
                    <span style={{ color: selectedCfg.color }}>{selectedCategory}</span>
                    <span className="text-sm font-normal text-muted-foreground">
                      — {formatCurrency(selectedCat?.total ?? 0)}
                    </span>
                  </span>
                ) : (
                  <span className="text-muted-foreground font-normal text-sm">
                    Sélectionnez une catégorie
                  </span>
                )}
                {selectedCategory && (
                  <button
                    onClick={() => setSelectedCategory(null)}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!selectedCategory ? (
                <div className="flex flex-col items-center justify-center h-48 text-center">
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mb-3">
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Cliquez sur une catégorie<br />pour voir ses opérations
                  </p>
                </div>
              ) : categoryExpenses.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">
                  Aucune opération dans cette catégorie
                </p>
              ) : (
                <div className="divide-y divide-border/60 max-h-80 overflow-y-auto">
                  {categoryExpenses.map((exp: any) => (
                    <div key={exp.id} className="flex items-center justify-between py-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate" title={exp.name}>
                          {exp.name}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatDateShort(exp.date)}
                          {exp.source === 'import' && (
                            <span className="ml-2 text-[10px] bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded">
                              Import
                            </span>
                          )}
                          {exp.source === 'fixed_charge' && (
                            <span className="ml-2 text-[10px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded">
                              Charge fixe
                            </span>
                          )}
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-expense ml-3 shrink-0">
                        -{formatCurrency(Number(exp.amount))}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  )
}
