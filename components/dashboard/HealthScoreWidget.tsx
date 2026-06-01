'use client'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { useAppStore } from '@/store/app.store'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts'
import { Heart, ArrowRight, TrendingUp, TrendingDown, Minus } from 'lucide-react'

function ScoreRing({ score, status }: { score: number; status: string }) {
  const color = status === 'good' ? '#10b981' : status === 'average' ? '#f59e0b' : '#ef4444'
  const r = 36
  const circumference = 2 * Math.PI * r
  const offset = circumference - (score / 100) * circumference

  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <svg className="absolute w-full h-full -rotate-90">
        <circle cx="48" cy="48" r={r} fill="none" stroke="#f3f4f6" strokeWidth="7" />
        <circle
          cx="48" cy="48" r={r} fill="none"
          stroke={color} strokeWidth="7"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      <div className="text-center">
        <span className="text-2xl font-bold" style={{ color }}>{score}</span>
        <span className="text-xs text-muted-foreground block">/100</span>
      </div>
    </div>
  )
}

export function HealthScoreWidget() {
  const { currentYear, currentMonth } = useAppStore()

  const { data, isLoading } = useQuery({
    queryKey: ['health-score', currentYear, currentMonth],
    queryFn: async () => {
      const res = await fetch(`/api/health-score?year=${currentYear}&month=${currentMonth}`)
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  if (isLoading) return <Skeleton className="h-40 w-full" />

  const trendScore = data?.history?.length >= 2
    ? data.history[data.history.length - 1].score - data.history[0].score
    : 0

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Heart className="w-4 h-4 text-primary" />
          Santé financière
        </CardTitle>
        <Link href="/health-score" className="text-xs text-primary flex items-center gap-1 hover:underline">
          Détails <ArrowRight className="w-3 h-3" />
        </Link>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4">
          <ScoreRing score={data?.score ?? 0} status={data?.status ?? 'average'} />
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm">{data?.statusLabel}</p>
            <div className="flex items-center gap-1 mt-0.5">
              {trendScore > 0
                ? <TrendingUp className="w-3.5 h-3.5 text-income" />
                : trendScore < 0
                ? <TrendingDown className="w-3.5 h-3.5 text-expense" />
                : <Minus className="w-3.5 h-3.5 text-muted-foreground" />
              }
              <span className={`text-xs ${trendScore > 0 ? 'text-income' : trendScore < 0 ? 'text-expense' : 'text-muted-foreground'}`}>
                {trendScore > 0 ? `+${trendScore}` : trendScore} pts sur 6 mois
              </span>
            </div>
            {/* Sparkline historique */}
            {data?.history?.length > 0 && (
              <div className="mt-2 h-10">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.history}>
                    <Tooltip
                      formatter={(v: number) => [`${v}/100`, 'Score']}
                      labelFormatter={(l: string) => l}
                      contentStyle={{ fontSize: 11, padding: '4px 8px' }}
                    />
                    <Line
                      type="monotone" dataKey="score"
                      stroke={data.status === 'good' ? '#10b981' : data.status === 'average' ? '#f59e0b' : '#ef4444'}
                      strokeWidth={2} dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
