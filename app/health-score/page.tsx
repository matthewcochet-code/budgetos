'use client'
import { useQuery } from '@tanstack/react-query'
import { useAppStore } from '@/store/app.store'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils/currency'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts'
import { Heart, Lightbulb, PiggyBank, Repeat, Landmark, BarChart2 } from 'lucide-react'

const CRITERIA = [
  { key: 'savings',    label: "Taux d'épargne",     icon: PiggyBank,  desc: 'Pondération 40% — Objectif : épargner 20%+ de vos revenus.' },
  { key: 'charges',   label: 'Ratio charges/revenus', icon: Repeat,   desc: 'Pondération 30% — Objectif : charges fixes < 30% des revenus.' },
  { key: 'patrimony', label: 'Évolution patrimoine', icon: Landmark,   desc: 'Pondération 20% — Basé sur le PnL de vos actifs.' },
  { key: 'regularity',label: 'Régularité des revenus', icon: BarChart2, desc: 'Pondération 10% — Stabilité de vos revenus sur 6 mois.' },
]

function ScoreCircle({ score, status, large = false }: { score: number; status: string; large?: boolean }) {
  const color = status === 'good' ? '#10b981' : status === 'average' ? '#f59e0b' : '#ef4444'
  const size = large ? 140 : 80
  const cx = size / 2, cy = size / 2
  const r = large ? 56 : 30
  const circumference = 2 * Math.PI * r
  const offset = circumference - (score / 100) * circumference

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg className="absolute -rotate-90" width={size} height={size}>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#f3f4f6" strokeWidth={large ? 10 : 6} />
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={large ? 10 : 6}
          strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1.2s ease' }}
        />
      </svg>
      <div className="text-center">
        <span className={`font-bold ${large ? 'text-4xl' : 'text-xl'}`} style={{ color }}>{score}</span>
        {large && <span className="text-sm text-muted-foreground block">/100</span>}
      </div>
    </div>
  )
}

export default function HealthScorePage() {
  const { currentYear, currentMonth } = useAppStore()

  const { data, isLoading } = useQuery({
    queryKey: ['health-score', currentYear, currentMonth],
    queryFn: async () => {
      const res = await fetch(`/api/health-score?year=${currentYear}&month=${currentMonth}`)
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const statusColor = (s: string) => s === 'good' ? 'text-income' : s === 'average' ? 'text-orange-500' : 'text-expense'
  const barColor = (score: number) => score >= 70 ? 'bg-green-500' : score >= 45 ? 'bg-orange-400' : 'bg-red-500'

  return (
    <div className="flex flex-col h-full">
      <Header title="Score de santé financière" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {isLoading ? (
          <div className="space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-40 w-full" />)}</div>
        ) : !data ? null : (
          <>
            {/* Score global */}
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-8">
                  <ScoreCircle score={data.score} status={data.status} large />
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <Heart className={`w-5 h-5 ${statusColor(data.status)}`} />
                      <h2 className={`text-2xl font-bold ${statusColor(data.status)}`}>{data.statusLabel}</h2>
                    </div>
                    <p className="text-sm text-muted-foreground mb-4">
                      Score calculé sur vos revenus, charges, épargne et patrimoine du mois courant.
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-muted-foreground mb-0.5">Revenus</p>
                        <p className="font-semibold text-income">{formatCurrency(data.meta.income)}</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-muted-foreground mb-0.5">Dépenses</p>
                        <p className="font-semibold text-expense">{formatCurrency(data.meta.expenses)}</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-muted-foreground mb-0.5">Taux d'épargne</p>
                        <p className="font-semibold">{data.meta.savingsRate}%</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-muted-foreground mb-0.5">Patrimoine total</p>
                        <p className="font-semibold">{formatCurrency(data.meta.totalPatrimony)}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Critères détaillés */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Décomposition du score</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {CRITERIA.map(({ key, label, icon: Icon, desc }) => {
                  const item = data.breakdown[key]
                  const weighted = Math.round(item.score * item.weight)
                  return (
                    <div key={key}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <Icon className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm font-medium">{label}</span>
                          <span className="text-xs text-muted-foreground">({Math.round(item.weight * 100)}%)</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-xs text-muted-foreground">{item.label}</span>
                          <span className={`text-sm font-bold ${item.score >= 70 ? 'text-income' : item.score >= 45 ? 'text-orange-500' : 'text-expense'}`}>
                            {item.score}/100
                          </span>
                          <span className="text-xs text-muted-foreground w-14 text-right">+{weighted} pts</span>
                        </div>
                      </div>
                      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-700 ${barColor(item.score)}`} style={{ width: `${item.score}%` }} />
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{desc}</p>
                    </div>
                  )
                })}
              </CardContent>
            </Card>

            {/* Historique 6 mois */}
            {data.history?.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">Évolution sur 6 mois</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={200}>
                    <LineChart data={data.history} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: number) => [`${v}/100`, 'Score']} />
                      <ReferenceLine y={70} stroke="#10b981" strokeDasharray="4 4" label={{ value: 'Bon', position: 'right', fontSize: 10, fill: '#10b981' }} />
                      <ReferenceLine y={45} stroke="#f59e0b" strokeDasharray="4 4" label={{ value: 'Moyen', position: 'right', fontSize: 10, fill: '#f59e0b' }} />
                      <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 4, fill: '#6366f1' }} activeDot={{ r: 6 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}

            {/* Conseils */}
            {data.tips?.length > 0 && (
              <Card className="border-blue-100 bg-blue-50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Lightbulb className="w-4 h-4 text-blue-500" />
                    Recommandations
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {data.tips.map((tip: string, i: number) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-blue-800">
                        <span className="text-blue-400 font-bold mt-0.5">→</span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  )
}
