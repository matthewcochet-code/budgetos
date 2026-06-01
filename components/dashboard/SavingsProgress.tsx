'use client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/currency'
import type { SavingsGoal } from '@/types/database'
import Link from 'next/link'

export function SavingsProgress({ goals }: { goals: SavingsGoal[] }) {
  const activeGoals = goals.filter(g => g.status === 'active')

  return (
    <Card className="h-full">
      <CardHeader className="pb-2 flex-row items-center justify-between">
        <CardTitle className="text-base">Objectifs d'épargne</CardTitle>
        <Link href="/savings" className="text-xs text-primary hover:underline">Gérer</Link>
      </CardHeader>
      <CardContent>
        {activeGoals.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-sm text-muted-foreground mb-3">Aucun objectif actif</p>
            <Link href="/savings" className="text-xs text-primary hover:underline">+ Créer un objectif</Link>
          </div>
        ) : (
          <div className="space-y-4">
            {activeGoals.slice(0, 4).map((goal) => {
              const pct = Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100))
              return (
                <div key={goal.id}>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-medium truncate">{goal.icon} {goal.name}</span>
                    <span className="text-xs text-muted-foreground ml-2">{pct}%</span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, background: goal.color }}
                    />
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-muted-foreground">{formatCurrency(goal.current_amount)}</span>
                    <span className="text-xs text-muted-foreground">{formatCurrency(goal.target_amount)}</span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
