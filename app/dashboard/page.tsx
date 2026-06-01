'use client'
import { useState } from 'react'
import { Settings2, Download, RefreshCw } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useAppStore } from '@/store/app.store'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { BalanceCards } from '@/components/dashboard/BalanceCards'
import { MonthlyTrend } from '@/components/dashboard/MonthlyTrend'
import { CategoryBreakdown } from '@/components/dashboard/CategoryBreakdown'
import { RecentExpenses } from '@/components/dashboard/RecentExpenses'
import { SavingsProgress } from '@/components/dashboard/SavingsProgress'
import { AlertBanner } from '@/components/dashboard/AlertBanner'
import { FixedChargesWidget } from '@/components/dashboard/FixedChargesWidget'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toaster'
import { DashboardCustomizer } from '@/components/dashboard/dashboard-customizer'
import { getDashboardLayout } from '@/lib/actions/preferences'

const DEFAULT_LAYOUT = {
  widgets: ['balance', 'cashflow', 'health_score', 'savings', 'subscriptions', 'goals'],
  order:   ['balance', 'cashflow', 'health_score', 'savings', 'subscriptions', 'goals'],
}

async function fetchDashboard(year: number, month: number) {
  const res = await fetch('/api/analytics/dashboard?year=' + year + '&month=' + month)
  if (!res.ok) throw new Error('Erreur')
  return res.json()
}

export default function DashboardPage() {
  const { currentYear, currentMonth } = useAppStore()
  const { toast } = useToast()
  const [pdfLoading, setPdfLoading] = useState(false)
  const [customizerOpen, setCustomizerOpen] = useState(false)

  const { data: layout } = useQuery({
    queryKey: ['dashboard-layout'],
    queryFn: getDashboardLayout,
    staleTime: 5 * 60 * 1000,
  })

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['dashboard', currentYear, currentMonth],
    queryFn: () => fetchDashboard(currentYear, currentMonth),
  })

  const handleExportPdf = async () => {
    setPdfLoading(true)
    const res = await fetch('/api/export/pdf?year=' + currentYear + '&month=' + currentMonth)
    if (res.ok) {
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'budget-' + currentYear + '-' + String(currentMonth).padStart(2, '0') + '.pdf'
      a.click()
      URL.revokeObjectURL(url)
      toast({ title: 'PDF téléchargé !', variant: 'success' })
    } else {
      toast({ title: 'Erreur génération PDF', variant: 'destructive' })
    }
    setPdfLoading(false)
  }

  const allExpenses    = data?.allExpenses ?? []
  const recentExpenses = data?.recentExpenses ?? []
  const categories     = data?.expensesByCategory ?? []
  const trend          = data?.monthlyTrend ?? []
  const goals          = data?.savingsGoals ?? []
  const alerts         = data?.alerts ?? []

  return (
    <div className="flex flex-col h-full">
      <Header title="Tableau de bord" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={'w-3.5 h-3.5 mr-1.5' + (isFetching ? ' animate-spin' : '')} />
            Actualiser
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportPdf} disabled={pdfLoading}>
            <Download className="w-3.5 h-3.5 mr-1.5" />
            Exporter PDF
          </Button>
          <Button variant="outline" size="sm" onClick={() => setCustomizerOpen(true)}>
            <Settings2 className="w-3.5 h-3.5 mr-1.5" />
            Personnaliser
          </Button>
        </div>

        {alerts.length > 0 && <AlertBanner alerts={alerts} />}

        {isLoading ? (
          <div className="grid grid-cols-5 gap-4">
            {[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
          </div>
        ) : (
          <BalanceCards
            totalIncome={data?.totalIncome ?? 0}
            totalExpenses={data?.totalExpenses ?? 0}
            balance={data?.balance ?? 0}
            savingsRate={data?.savingsRate ?? 0}
            cumulativeBalance={data?.cumulativeBalance ?? 0}
            previousMonthBalance={data?.previousMonthBalance ?? 0}
          />
        )}

        <div className="grid grid-cols-3 gap-6">
          <div className="col-span-2">
            {isLoading ? <Skeleton className="h-64 rounded-xl" /> : <MonthlyTrend trend={trend} />}
          </div>
          <div>
            {isLoading ? (
              <Skeleton className="h-64 rounded-xl" />
            ) : (
              <CategoryBreakdown
                categories={categories}
                total={data?.totalExpenses ?? 0}
                expenses={allExpenses}
              />
            )}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-6">
          <div>
            {isLoading ? <Skeleton className="h-72 rounded-xl" /> : <FixedChargesWidget year={currentYear} month={currentMonth} />}
          </div>
          <div>
            {isLoading ? <Skeleton className="h-72 rounded-xl" /> : <RecentExpenses expenses={recentExpenses} />}
          </div>
          <div>
            {isLoading ? <Skeleton className="h-72 rounded-xl" /> : <SavingsProgress goals={goals} />}
          </div>
        </div>

        <DashboardCustomizer
          open={customizerOpen}
          onOpenChange={setCustomizerOpen}
          initialLayout={layout ?? DEFAULT_LAYOUT}
        />

      </div>
    </div>
  )
}