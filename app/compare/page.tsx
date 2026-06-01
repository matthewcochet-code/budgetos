'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts'
import { formatCurrency, formatCurrencyShort } from '@/lib/utils/currency'
import { MONTHS_FR } from '@/lib/utils/date'
import { TrendingUp, TrendingDown, Minus, GitCompare } from 'lucide-react'

const currentYear = new Date().getFullYear()
const years = [currentYear, currentYear - 1]

function buildMonthOptions() {
  const opts = []
  for (const y of years) {
    for (let m = 12; m >= 1; m--) {
      if (y === currentYear && m > new Date().getMonth() + 1) continue
      opts.push({ value: `${y}-${m}`, label: `${MONTHS_FR[m-1]} ${y}` })
    }
  }
  return opts
}

const MONTH_OPTIONS = buildMonthOptions()

interface CompareData {
  m1: { label: string; totalIncome: number; totalExpenses: number; balance: number; categories: {category:string; total:number}[] }
  m2: { label: string; totalIncome: number; totalExpenses: number; balance: number; categories: {category:string; total:number}[] }
}

function DiffBadge({ v1, v2, invert = false }: { v1: number; v2: number; invert?: boolean }) {
  const diff = v2 - v1
  const pct = v1 > 0 ? ((diff / v1) * 100) : 0
  const isGood = invert ? diff < 0 : diff > 0
  if (Math.abs(pct) < 1) return <span className="text-xs text-muted-foreground flex items-center gap-1"><Minus className="w-3 h-3" />stable</span>
  return (
    <span className={`text-xs flex items-center gap-1 font-semibold ${isGood ? 'text-income' : 'text-expense'}`}>
      {diff > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
      {diff > 0 ? '+' : ''}{pct.toFixed(1)}%
    </span>
  )
}

export default function ComparePage() {
  const [m1Sel, setM1Sel] = useState(MONTH_OPTIONS[1]?.value ?? '')
  const [m2Sel, setM2Sel] = useState(MONTH_OPTIONS[0]?.value ?? '')

  const { data, isLoading, refetch } = useQuery<CompareData>({
    queryKey: ['compare', m1Sel, m2Sel],
    queryFn: async () => {
      const res = await fetch(`/api/analytics/compare?m1=${m1Sel}&m2=${m2Sel}`)
      if (!res.ok) throw new Error()
      return res.json()
    },
    enabled: !!m1Sel && !!m2Sel && m1Sel !== m2Sel,
  })

  const barData = data ? [
    { label: 'Revenus', m1: data.m1.totalIncome, m2: data.m2.totalIncome },
    { label: 'Dépenses', m1: data.m1.totalExpenses, m2: data.m2.totalExpenses },
    { label: 'Solde', m1: data.m1.balance, m2: data.m2.balance },
  ] : []

  // Données radar par catégorie
  const allCategories = data ? Array.from(new Set([
    ...data.m1.categories.map(c => c.category),
    ...data.m2.categories.map(c => c.category),
  ])) : []

  const radarData = allCategories.map(cat => ({
    category: cat.substring(0, 10),
    m1: data?.m1.categories.find(c => c.category === cat)?.total ?? 0,
    m2: data?.m2.categories.find(c => c.category === cat)?.total ?? 0,
  }))

  return (
    <div className="flex flex-col h-full">
      <Header title="Comparaison mensuelle" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Sélecteurs */}
        <Card>
          <CardContent className="pt-5">
            <div className="flex items-center gap-4">
              <div className="flex-1">
                <p className="text-xs text-muted-foreground mb-1.5">Mois 1 (référence)</p>
                <Select value={m1Sel} onValueChange={setM1Sel}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MONTH_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center mt-5">
                <GitCompare className="w-5 h-5 text-muted-foreground" />
              </div>
              <div className="flex-1">
                <p className="text-xs text-muted-foreground mb-1.5">Mois 2 (à comparer)</p>
                <Select value={m2Sel} onValueChange={setM2Sel}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {MONTH_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {m1Sel === m2Sel && (
          <div className="text-center py-8 text-muted-foreground text-sm">Sélectionnez deux mois différents</div>
        )}

        {isLoading && (
          <div className="space-y-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-64" />
          </div>
        )}

        {data && !isLoading && (
          <>
            {/* Cartes de résumé côte à côte */}
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: data.m1.label, d: data.m1, other: data.m2, isRef: true },
                { label: data.m2.label, d: data.m2, other: data.m1, isRef: false },
              ].map(({ label, d, other, isRef }) => (
                <Card key={label} className={isRef ? 'border-blue-200' : 'border-green-200'}>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm capitalize flex items-center justify-between">
                      {label}
                      {isRef && <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Référence</span>}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[
                      { l: 'Revenus', v: d.totalIncome, ov: other.totalIncome, col: 'text-income', invert: false },
                      { l: 'Dépenses', v: d.totalExpenses, ov: other.totalExpenses, col: 'text-expense', invert: true },
                      { l: 'Solde', v: d.balance, ov: other.balance, col: d.balance >= 0 ? 'text-income' : 'text-expense', invert: false },
                    ].map(({ l, v, ov, col, invert }) => (
                      <div key={l} className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">{l}</span>
                        <div className="text-right">
                          <p className={`text-sm font-bold ${col}`}>{formatCurrency(v)}</p>
                          {!isRef && <DiffBadge v1={ov} v2={v} invert={invert} />}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Graphique comparatif barres */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Revenus / Dépenses / Solde</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={barData} barSize={28}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={formatCurrencyShort} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={70} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Legend formatter={(v) => v === 'm1' ? data.m1.label : data.m2.label} />
                    <Bar dataKey="m1" name="m1" fill="#3b82f6" radius={[4,4,0,0]} />
                    <Bar dataKey="m2" name="m2" fill="#10b981" radius={[4,4,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Radar par catégories */}
            {radarData.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Répartition par catégorie</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={280}>
                    <RadarChart data={radarData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="category" tick={{ fontSize: 11 }} />
                      <Radar name={data.m1.label} dataKey="m1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.15} />
                      <Radar name={data.m2.label} dataKey="m2" stroke="#10b981" fill="#10b981" fillOpacity={0.15} />
                      <Legend />
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    </RadarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Tableau détail par catégorie */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Détail par catégorie</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="divide-y divide-border">
                  <div className="flex items-center py-2 text-xs font-semibold text-muted-foreground">
                    <span className="flex-1">Catégorie</span>
                    <span className="w-28 text-right capitalize">{data.m1.label}</span>
                    <span className="w-28 text-right capitalize">{data.m2.label}</span>
                    <span className="w-20 text-right">Évolution</span>
                  </div>
                  {allCategories.map(cat => {
                    const v1 = data.m1.categories.find(c => c.category === cat)?.total ?? 0
                    const v2 = data.m2.categories.find(c => c.category === cat)?.total ?? 0
                    const diff = v2 - v1
                    const pct = v1 > 0 ? ((diff / v1) * 100) : 0
                    return (
                      <div key={cat} className="flex items-center py-2.5">
                        <span className="flex-1 text-sm">{cat}</span>
                        <span className="w-28 text-right text-sm">{formatCurrency(v1)}</span>
                        <span className="w-28 text-right text-sm">{formatCurrency(v2)}</span>
                        <span className={`w-20 text-right text-xs font-semibold ${diff > 0 ? 'text-expense' : diff < 0 ? 'text-income' : 'text-muted-foreground'}`}>
                          {Math.abs(pct) < 1 ? '—' : `${diff > 0 ? '+' : ''}${pct.toFixed(0)}%`}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  )
}
