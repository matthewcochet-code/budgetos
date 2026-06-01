'use client'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils/currency'
import { RefreshCw, AlertCircle, ArrowRight } from 'lucide-react'
import type { Subscription } from '@/types/database'

function toMonthly(amount: number, freq: string) {
  if (freq === 'annual') return amount / 12
  if (freq === 'weekly') return amount * 4.33
  return amount
}

function daysUntil(dateStr: string) {
  const d = new Date(dateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

export function SubscriptionsWidget() {
  const { data: subs = [], isLoading } = useQuery<Subscription[]>({
    queryKey: ['subscriptions'],
    queryFn: async () => {
      const res = await fetch('/api/subscriptions')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const active = subs.filter(s => s.is_active)
  const totalMonthly = active.reduce((sum, s) => sum + toMonthly(s.amount, s.frequency), 0)
  const upcoming = active.filter(s => daysUntil(s.renewal_date) <= 7 && daysUntil(s.renewal_date) >= 0)
  const top = active.slice(0, 4)

  if (isLoading) return <Skeleton className="h-40 w-full" />

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-primary" />
          Abonnements ce mois
        </CardTitle>
        <Link href="/subscriptions" className="text-xs text-primary flex items-center gap-1 hover:underline">
          Tout voir <ArrowRight className="w-3 h-3" />
        </Link>
      </CardHeader>
      <CardContent>
        {active.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-3">Aucun abonnement</p>
        ) : (
          <>
            <div className="flex items-center justify-between mb-3 pb-3 border-b">
              <span className="text-xs text-muted-foreground">{active.length} abonnement{active.length > 1 ? 's' : ''}</span>
              <span className="font-bold text-expense">{formatCurrency(totalMonthly)}<span className="text-xs font-normal text-muted-foreground">/mois</span></span>
            </div>
            <div className="space-y-1.5">
              {top.map(sub => {
                const days = daysUntil(sub.renewal_date)
                return (
                  <div key={sub.id} className="flex items-center justify-between py-0.5">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: sub.color }} />
                      <span className="text-sm truncate max-w-[140px]">{sub.name}</span>
                      {days <= 3 && days >= 0 && (
                        <AlertCircle className="w-3 h-3 text-orange-500 flex-shrink-0" />
                      )}
                    </div>
                    <span className="text-sm font-medium flex-shrink-0">
                      {formatCurrency(toMonthly(sub.amount, sub.frequency))}
                    </span>
                  </div>
                )
              })}
              {active.length > 4 && (
                <p className="text-xs text-muted-foreground pt-1">+{active.length - 4} autre{active.length - 4 > 1 ? 's' : ''}…</p>
              )}
            </div>
            {upcoming.length > 0 && (
              <div className="mt-3 pt-3 border-t flex items-center gap-2 text-orange-600">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                <p className="text-xs">
                  {upcoming.length} renouvellement{upcoming.length > 1 ? 's' : ''} dans les 7 prochains jours
                </p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
