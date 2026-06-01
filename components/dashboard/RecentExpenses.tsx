// RecentExpenses widget
'use client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDateShort } from '@/lib/utils/date'
import type { MonthlyExpense } from '@/types/database'
import Link from 'next/link'

export function RecentExpenses({ expenses }: { expenses: MonthlyExpense[] }) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-2 flex-row items-center justify-between">
        <CardTitle className="text-base">Dernières dépenses</CardTitle>
        <Link href="/expenses" className="text-xs text-primary hover:underline">Voir tout</Link>
      </CardHeader>
      <CardContent>
        {expenses.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Aucune dépense ce mois</p>
        ) : (
          <div className="space-y-3">
            {expenses.slice(0, 6).map((expense) => (
              <div key={expense.id} className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{expense.name}</p>
                  <p className="text-xs text-muted-foreground">{formatDateShort(expense.date)}</p>
                </div>
                <span className="text-sm font-semibold text-expense ml-3 shrink-0">
                  -{formatCurrency(expense.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
