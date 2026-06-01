'use client'
import { useQuery } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils/currency'
import Link from 'next/link'

export function FixedChargesWidget({ year, month }: { year: number; month: number }) {
  const { data: charges } = useQuery({
    queryKey: ['fixed-charges'],
    queryFn: async () => {
      const res = await fetch('/api/fixed-charges')
      return res.json()
    },
  })

  const active = charges?.filter((c: any) => c.is_active) ?? []
  const total = active.reduce((s: number, c: any) => s + c.current_amount, 0)

  return (
    <Card className="h-full">
      <CardHeader className="pb-2 flex-row items-center justify-between">
        <CardTitle className="text-base">Charges fixes</CardTitle>
        <Link href="/fixed-charges" className="text-xs text-primary hover:underline">Gérer</Link>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {active.slice(0, 5).map((charge: any) => (
            <div key={charge.id} className="flex items-center justify-between py-1.5 border-b border-border last:border-0">
              <div>
                <p className="text-sm font-medium">{charge.name}</p>
                {charge.day_of_month && (
                  <p className="text-xs text-muted-foreground">Prélevé le {charge.day_of_month}</p>
                )}
              </div>
              <span className="text-sm font-semibold text-expense">{formatCurrency(charge.current_amount)}</span>
            </div>
          ))}
          {active.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">
              <Link href="/fixed-charges" className="text-primary hover:underline">+ Ajouter une charge fixe</Link>
            </p>
          )}
        </div>
        {active.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border flex justify-between">
            <span className="text-sm text-muted-foreground">Total mensuel</span>
            <span className="text-sm font-bold text-expense">{formatCurrency(total)}</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
