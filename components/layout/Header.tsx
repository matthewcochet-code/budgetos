'use client'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useAppStore } from '@/store/app.store'
import { formatMonthYear, getPreviousMonth } from '@/lib/utils/date'

export function Header({ title }: { title: string }) {
  const { currentYear, currentMonth, setCurrentPeriod, resetToCurrentMonth } = useAppStore()

  const goToPrevious = () => {
    const prev = getPreviousMonth(currentYear, currentMonth)
    setCurrentPeriod(prev.year, prev.month)
  }

  const goToNext = () => {
    const next = currentMonth === 12
      ? { year: currentYear + 1, month: 1 }
      : { year: currentYear, month: currentMonth + 1 }
    setCurrentPeriod(next.year, next.month)
  }

  const isCurrentMonth = () => {
    const now = new Date()
    return currentYear === now.getFullYear() && currentMonth === now.getMonth() + 1
  }

  return (
    <header className="h-14 border-b border-border bg-background flex items-center justify-between px-6">
      <h1 className="text-lg font-semibold text-foreground">{title}</h1>

      <div className="flex items-center gap-2">
        {!isCurrentMonth() && (
          <Button variant="ghost" size="sm" onClick={resetToCurrentMonth} className="text-muted-foreground">
            <RotateCcw className="w-3.5 h-3.5 mr-1.5" />
            Mois actuel
          </Button>
        )}
        <div className="flex items-center gap-1 bg-secondary rounded-lg p-1">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={goToPrevious}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="text-sm font-medium px-2 min-w-[130px] text-center capitalize">
            {formatMonthYear(currentYear, currentMonth)}
          </span>
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={goToNext} disabled={isCurrentMonth()}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </header>
  )
}
