'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils/currency'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend, LineChart, Line, ReferenceLine,
} from 'recharts'
import { Download, TrendingUp, TrendingDown, Trophy, AlertTriangle, CalendarDays, ArrowUp, ArrowDown } from 'lucide-react'

const MONTHS_FR = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc']

interface MonthData {
  month: number; income: number; expenses: number; balance: number; savings_rate: number
}
interface AnnualData {
  year: number; months: MonthData[]; totalIncome: number; totalExpenses: number
  totalBalance: number; savingsRate: number; avgMonthlyExpenses: number
  bestMonth: MonthData | null; worstMonth: MonthData | null
  topCategories: { name: string; total: number }[]
  activeMonthsCount: number
}
interface ReportData {
  current: AnnualData; previous: AnnualData
  comparison: { income: number; expenses: number; balance: number; incomePct: number | null; expensesPct: number | null }
  year: number; prevYear: number
}

function DeltaBadge({ pct, invert = false }: { pct: number | null; invert?: boolean }) {
  if (pct === null) return <span className="text-xs text-muted-foreground">—</span>
  const positive = invert ? pct < 0 : pct >= 0
  return (
    <Badge className={`text-xs gap-1 ${positive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
      {pct >= 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
      {Math.abs(pct)}%
    </Badge>
  )
}

export default function AnnualReportPage() {
  const currentYear = new Date().getFullYear()
  const [year, setYear] = useState(currentYear)
  const [downloading, setDownloading] = useState(false)

  const { data, isLoading } = useQuery<ReportData>({
    queryKey: ['annual-report', year],
    queryFn: async () => {
      const res = await fetch(`/api/reports/annual?year=${year}`)
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const handleDownloadPdf = async () => {
    setDownloading(true)
    try {
      const res = await fetch(`/api/export/pdf/annual?year=${year}`)
      if (!res.ok) throw new Error()
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `budget-annuel-${year}.pdf`; a.click()
      URL.revokeObjectURL(url)
    } finally {
      setDownloading(false)
    }
  }

  const chartData = data?.current.months.map(m => ({
    name: MONTHS_FR[m.month - 1],
    Revenus: m.income,
    Dépenses: m.expenses,
    Solde: m.balance,
  })) ?? []

  const balanceData = data?.current.months.map(m => ({
    name: MONTHS_FR[m.month - 1],
    Solde: m.balance,
    'Épargne %': m.savings_rate,
  })) ?? []

  return (
    <div className="flex flex-col h-full">
      <Header title="Rapport annuel" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Sélecteur d'année + export */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setYear(y => y - 1)}>←</Button>
            <span className="text-lg font-bold px-2">{year}</span>
            <Button variant="outline" size="sm" onClick={() => setYear(y => y + 1)} disabled={year >= currentYear}>→</Button>
          </div>
          <Button onClick={handleDownloadPdf} disabled={downloading || !data} size="sm" variant="outline">
            <Download className="w-4 h-4 mr-2" />
            {downloading ? 'Génération…' : 'Exporter PDF'}
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1,2,3].map(i => <Skeleton key={i} className="h-40 w-full" />)}
          </div>
        ) : !data ? null : (
          <>
            {/* Métriques clés */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <Card className="p-4">
                <p className="text-xs text-muted-foreground mb-1">Revenus {year}</p>
                <p className="text-2xl font-bold text-income">{formatCurrency(data.current.totalIncome)}</p>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xs text-muted-foreground">{data.prevYear}</p>
                  <DeltaBadge pct={data.comparison.incomePct} />
                </div>
              </Card>
              <Card className="p-4">
                <p className="text-xs text-muted-foreground mb-1">Dépenses {year}</p>
                <p className="text-2xl font-bold text-expense">{formatCurrency(data.current.totalExpenses)}</p>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xs text-muted-foreground">{data.prevYear}</p>
                  <DeltaBadge pct={data.comparison.expensesPct} invert />
                </div>
              </Card>
              <Card className="p-4">
                <p className="text-xs text-muted-foreground mb-1">Solde net {year}</p>
                <p className={`text-2xl font-bold ${data.current.totalBalance >= 0 ? 'text-income' : 'text-expense'}`}>
                  {formatCurrency(data.current.totalBalance)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Taux d'épargne {data.current.savingsRate}%</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs text-muted-foreground mb-1">Moy. dépenses/mois</p>
                <p className="text-2xl font-bold">{formatCurrency(data.current.avgMonthlyExpenses)}</p>
                <p className="text-xs text-muted-foreground mt-1">{data.current.activeMonthsCount} mois actifs</p>
              </Card>
            </div>

            {/* Meilleur / Pire mois */}
            <div className="grid grid-cols-2 gap-4">
              {data.current.bestMonth && (
                <Card className="p-4 border-green-200 bg-green-50">
                  <div className="flex items-center gap-2 mb-2">
                    <Trophy className="w-4 h-4 text-green-600" />
                    <p className="text-sm font-medium text-green-800">Meilleur mois</p>
                  </div>
                  <p className="text-xl font-bold text-green-700">{MONTHS_FR[data.current.bestMonth.month - 1]} {year}</p>
                  <p className="text-lg font-semibold text-green-600">{formatCurrency(data.current.bestMonth.balance)}</p>
                  <p className="text-xs text-green-600 mt-0.5">Épargne : {data.current.bestMonth.savings_rate}%</p>
                </Card>
              )}
              {data.current.worstMonth && (
                <Card className="p-4 border-orange-200 bg-orange-50">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="w-4 h-4 text-orange-600" />
                    <p className="text-sm font-medium text-orange-800">Mois le plus difficile</p>
                  </div>
                  <p className="text-xl font-bold text-orange-700">{MONTHS_FR[data.current.worstMonth.month - 1]} {year}</p>
                  <p className={`text-lg font-semibold ${data.current.worstMonth.balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(data.current.worstMonth.balance)}
                  </p>
                  <p className="text-xs text-orange-600 mt-0.5">Épargne : {data.current.worstMonth.savings_rate}%</p>
                </Card>
              )}
            </div>

            {/* Bar chart revenus vs dépenses */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Revenus vs Dépenses par mois</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={chartData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={v => v === 0 ? '0' : `${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Legend />
                    <Bar dataKey="Revenus"  fill="#10b981" radius={[3,3,0,0]} maxBarSize={28} />
                    <Bar dataKey="Dépenses" fill="#ef4444" radius={[3,3,0,0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Solde mensuel (line chart) */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Solde mensuel</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={balanceData} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${Math.round(v / 1000)}k`} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <ReferenceLine y={0} stroke="#e5e7eb" strokeDasharray="4 4" />
                    <Line type="monotone" dataKey="Solde" stroke="#6366f1" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Comparaison N-1 */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-primary" />
                  Comparaison {year} vs {data.prevYear}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { label: 'Revenus', cur: data.current.totalIncome, prev: data.previous.totalIncome, pct: data.comparison.incomePct, positive: true },
                    { label: 'Dépenses', cur: data.current.totalExpenses, prev: data.previous.totalExpenses, pct: data.comparison.expensesPct, positive: false },
                    { label: 'Solde net', cur: data.current.totalBalance, prev: data.previous.totalBalance, pct: null, positive: true },
                    { label: 'Taux d\'épargne', cur: data.current.savingsRate, prev: data.previous.savingsRate, pct: null, positive: true, isPercent: true },
                  ].map(row => (
                    <div key={row.label} className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
                      <span className="text-sm text-muted-foreground w-32">{row.label}</span>
                      <div className="flex items-center gap-6 text-sm">
                        <div className="text-right w-28">
                          <span className="text-xs text-muted-foreground block">{data.prevYear}</span>
                          <span className="font-medium">{row.isPercent ? `${row.prev}%` : formatCurrency(row.prev)}</span>
                        </div>
                        <div className="text-right w-28">
                          <span className="text-xs text-muted-foreground block">{year}</span>
                          <span className="font-bold">{row.isPercent ? `${row.cur}%` : formatCurrency(row.cur)}</span>
                        </div>
                        {row.pct !== null ? <DeltaBadge pct={row.pct} invert={!row.positive} /> : (
                          <div className="w-12 flex justify-center">
                            {row.cur > row.prev
                              ? <TrendingUp className={`w-4 h-4 ${row.positive ? 'text-green-500' : 'text-red-500'}`} />
                              : row.cur < row.prev
                              ? <TrendingDown className={`w-4 h-4 ${row.positive ? 'text-red-500' : 'text-green-500'}`} />
                              : <span className="text-muted-foreground text-xs">=</span>
                            }
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Top catégories */}
            {data.current.topCategories.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Principaux postes de dépenses</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {data.current.topCategories.map((cat, i) => {
                      const pct = data.current.totalExpenses > 0 ? Math.round((cat.total / data.current.totalExpenses) * 100) : 0
                      return (
                        <div key={cat.name}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium">{cat.name}</span>
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-muted-foreground">{pct}%</span>
                              <span className="text-sm font-bold">{formatCurrency(cat.total)}</span>
                            </div>
                          </div>
                          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full bg-primary transition-all"
                              style={{ width: `${pct}%`, opacity: 1 - i * 0.1 }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  )
}
