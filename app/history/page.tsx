'use client'
import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils/currency'
import { formatMonthYear } from '@/lib/utils/date'
import { Calendar, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { useAppStore } from '@/store/app.store'

export default function HistoryPage() {
  const { setCurrentPeriod } = useAppStore()
  const supabase = createClient()

  const { data: periods = [], isLoading } = useQuery({
    queryKey: ['history'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return []
      const { data } = await supabase
        .from('monthly_periods')
        .select('*')
        .eq('user_id', user.id)
        .order('year', { ascending: false })
        .order('month', { ascending: false })
      return data ?? []
    },
  })

  return (
    <div className="flex flex-col h-full">
      <Header title="Historique" />
      <div className="flex-1 overflow-y-auto p-6">
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <Calendar className="w-4 h-4" /> Tous les mois
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[...Array(6)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
            ) : periods.length === 0 ? (
              <p className="text-center py-12 text-muted-foreground text-sm">Aucun historique disponible</p>
            ) : (
              <div className="divide-y divide-border">
                {periods.map((period: any) => {
                  const balance = period.balance ?? (period.total_income ?? 0) - (period.total_expenses ?? 0)
                  const isPositive = balance >= 0
                  const isOpen = period.status === 'open'
                  return (
                    <div
                      key={period.id}
                      className="flex items-center justify-between py-4 cursor-pointer hover:bg-secondary/50 rounded-lg px-2 -mx-2 transition-colors"
                      onClick={() => setCurrentPeriod(period.year, period.month)}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-primary/10 flex flex-col items-center justify-center">
                          <span className="text-xs font-bold text-primary">{period.month.toString().padStart(2, '0')}</span>
                          <span className="text-[10px] text-muted-foreground">{period.year}</span>
                        </div>
                        <div>
                          <p className="font-medium capitalize">{formatMonthYear(period.year, period.month)}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <Badge variant={isOpen ? 'default' : 'secondary'} className="text-[10px] py-0">
                              {isOpen ? 'En cours' : 'Clôturé'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="flex items-center gap-1 justify-end">
                          {isPositive
                            ? <TrendingUp className="w-3.5 h-3.5 text-income" />
                            : <TrendingDown className="w-3.5 h-3.5 text-expense" />}
                          <span className={`font-bold ${isPositive ? 'text-income' : 'text-expense'}`}>
                            {formatCurrency(Math.abs(balance))}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5 space-x-2">
                          <span className="text-income">+{formatCurrency(period.total_income ?? 0)}</span>
                          <span className="text-expense">-{formatCurrency(period.total_expenses ?? 0)}</span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
