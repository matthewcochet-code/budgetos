'use client'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useAppStore } from '@/store/app.store'
import { Header } from '@/components/layout/Header'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency } from '@/lib/utils/currency'
import { cn } from '@/lib/utils/cn'
import { TrendingUp, TrendingDown, Repeat, RefreshCw, ChevronLeft, ChevronRight, X } from 'lucide-react'

const MONTHS_FR = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre']
const DAYS_FR   = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']

interface DayData {
  day: number
  totalExpenses: number
  totalIncome: number
  expenses:      { id: string; name: string; amount: number; category_id: string | null }[]
  incomes:       { id: string; name: string; amount: number }[]
  fixedCharges:  { id: string; name: string; amount: number }[]
  subscriptions: { id: string; name: string; amount: number; color: string }[]
  hasActivity: boolean
  hasUpcoming: boolean
}

export default function CalendarPage() {
  const { currentYear, currentMonth, setCurrentPeriod } = useAppStore()
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null)

  const { data, isLoading } = useQuery<{ days: DayData[]; year: number; month: number }>({
    queryKey: ['calendar', currentYear, currentMonth],
    queryFn: async () => {
      const res = await fetch(`/api/calendar?year=${currentYear}&month=${currentMonth}`)
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const prevMonth = () => {
    if (currentMonth === 1) setCurrentPeriod(currentYear - 1, 12)
    else setCurrentPeriod(currentYear, currentMonth - 1)
  }
  const nextMonth = () => {
    if (currentMonth === 12) setCurrentPeriod(currentYear + 1, 1)
    else setCurrentPeriod(currentYear, currentMonth + 1)
  }

  // Calcul du jour de départ (lundi = 0)
  const firstDayOfWeek = (() => {
    const d = new Date(currentYear, currentMonth - 1, 1).getDay()
    return d === 0 ? 6 : d - 1  // convertir dimanche=0 → lundi=0
  })()

  const today = new Date()
  const isToday = (day: number) =>
    today.getDate() === day &&
    today.getMonth() + 1 === currentMonth &&
    today.getFullYear() === currentYear

  const totalExpenses = data?.days.reduce((s, d) => s + d.totalExpenses, 0) ?? 0
  const totalIncome   = data?.days.reduce((s, d) => s + d.totalIncome,   0) ?? 0

  return (
    <div className="flex flex-col h-full">
      <Header title="Calendrier financier" />
      <div className="flex-1 overflow-y-auto p-6 space-y-4">

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={prevMonth} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <h2 className="text-xl font-bold min-w-[200px] text-center">
              {MONTHS_FR[currentMonth - 1]} {currentYear}
            </h2>
            <button onClick={nextMonth} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-green-100 border border-green-300" />
              <span className="text-muted-foreground">Revenus</span>
              <span className="font-semibold text-income ml-1">{formatCurrency(totalIncome)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm bg-red-100 border border-red-300" />
              <span className="text-muted-foreground">Dépenses</span>
              <span className="font-semibold text-expense ml-1">{formatCurrency(totalExpenses)}</span>
            </div>
          </div>
        </div>

        {/* Légende */}
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-400 inline-block" /> Charge fixe à venir</div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-purple-400 inline-block" /> Abonnement</div>
          <div className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-400 inline-block" /> Aujourd'hui</div>
        </div>

        {/* Grille calendrier */}
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            {/* En-têtes jours */}
            <div className="grid grid-cols-7 border-b border-border">
              {DAYS_FR.map(d => (
                <div key={d} className={cn(
                  'py-2 text-center text-xs font-semibold text-muted-foreground',
                  (d === 'Sam' || d === 'Dim') && 'text-blue-400'
                )}>{d}</div>
              ))}
            </div>

            {/* Jours */}
            {isLoading ? (
              <div className="grid grid-cols-7">
                {Array.from({ length: 35 }).map((_, i) => (
                  <div key={i} className="h-24 border-b border-r border-border p-1">
                    <Skeleton className="h-full w-full" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-7">
                {/* Jours vides avant le 1er */}
                {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-28 border-b border-r border-border bg-gray-50/50" />
                ))}

                {(data?.days ?? []).map(dayData => {
                  const col = (firstDayOfWeek + dayData.day - 1) % 7
                  const isWeekend = col >= 5
                  const selected = selectedDay?.day === dayData.day
                  const today = isToday(dayData.day)

                  return (
                    <div
                      key={dayData.day}
                      onClick={() => setSelectedDay(selected ? null : dayData)}
                      className={cn(
                        'h-28 border-b border-r border-border p-1.5 cursor-pointer transition-colors overflow-hidden',
                        'hover:bg-blue-50/40',
                        isWeekend && 'bg-gray-50/40',
                        selected && 'bg-blue-50 ring-2 ring-inset ring-blue-300',
                        today && 'bg-orange-50/60',
                      )}
                    >
                      {/* Numéro du jour */}
                      <div className={cn(
                        'text-sm font-semibold mb-1 w-6 h-6 flex items-center justify-center rounded-full',
                        today ? 'bg-orange-400 text-white' : isWeekend ? 'text-blue-400' : 'text-foreground'
                      )}>
                        {dayData.day}
                      </div>

                      {/* Indicateurs */}
                      <div className="space-y-0.5">
                        {dayData.totalIncome > 0 && (
                          <div className="flex items-center gap-1 text-[10px] text-green-700 bg-green-100 rounded px-1 py-0.5 truncate">
                            <TrendingUp className="w-2.5 h-2.5 flex-shrink-0" />
                            <span className="truncate font-medium">{formatCurrency(dayData.totalIncome)}</span>
                          </div>
                        )}
                        {dayData.totalExpenses > 0 && (
                          <div className="flex items-center gap-1 text-[10px] text-red-700 bg-red-100 rounded px-1 py-0.5 truncate">
                            <TrendingDown className="w-2.5 h-2.5 flex-shrink-0" />
                            <span className="truncate font-medium">{formatCurrency(dayData.totalExpenses)}</span>
                          </div>
                        )}
                        {dayData.fixedCharges.slice(0, 1).map(fc => (
                          <div key={fc.id} className="flex items-center gap-1 text-[10px] text-blue-700 bg-blue-100 rounded px-1 py-0.5 truncate">
                            <Repeat className="w-2.5 h-2.5 flex-shrink-0" />
                            <span className="truncate">{fc.name}</span>
                          </div>
                        ))}
                        {dayData.subscriptions.slice(0, 1).map(sub => (
                          <div key={sub.id} className="flex items-center gap-1 text-[10px] text-purple-700 bg-purple-100 rounded px-1 py-0.5 truncate">
                            <RefreshCw className="w-2.5 h-2.5 flex-shrink-0" />
                            <span className="truncate">{sub.name}</span>
                          </div>
                        ))}
                        {(dayData.fixedCharges.length + dayData.subscriptions.length) > 2 && (
                          <div className="text-[9px] text-muted-foreground px-1">
                            +{dayData.fixedCharges.length + dayData.subscriptions.length - 1} autre{dayData.fixedCharges.length + dayData.subscriptions.length - 1 > 1 ? 's' : ''}
                          </div>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Détail du jour sélectionné */}
        {selectedDay && (
          <Card className="border-blue-200">
            <CardContent className="pt-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold">
                  {selectedDay.day} {MONTHS_FR[currentMonth - 1]} {currentYear}
                </h3>
                <button onClick={() => setSelectedDay(null)} className="p-1 hover:bg-gray-100 rounded">
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              {selectedDay.incomes.length === 0 && selectedDay.expenses.length === 0 &&
               selectedDay.fixedCharges.length === 0 && selectedDay.subscriptions.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">Aucune activité ce jour</p>
              ) : (
                <div className="space-y-3">
                  {selectedDay.incomes.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <TrendingUp className="w-3 h-3 text-income" /> Revenus
                      </p>
                      {selectedDay.incomes.map(i => (
                        <div key={i.id} className="flex justify-between items-center py-1.5 border-b border-gray-50 last:border-0">
                          <span className="text-sm">{i.name}</span>
                          <span className="font-semibold text-income text-sm">{formatCurrency(i.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {selectedDay.expenses.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <TrendingDown className="w-3 h-3 text-expense" /> Dépenses
                      </p>
                      {selectedDay.expenses.map(e => (
                        <div key={e.id} className="flex justify-between items-center py-1.5 border-b border-gray-50 last:border-0">
                          <div>
                            <span className="text-sm">{e.name}</span>
                            {e.category_id && <span className="ml-2 text-xs text-muted-foreground">{e.category_id}</span>}
                          </div>
                          <span className="font-semibold text-expense text-sm">{formatCurrency(e.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {selectedDay.fixedCharges.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <Repeat className="w-3 h-3 text-blue-500" /> Charges fixes prévues
                      </p>
                      {selectedDay.fixedCharges.map(fc => (
                        <div key={fc.id} className="flex justify-between items-center py-1.5 border-b border-gray-50 last:border-0">
                          <span className="text-sm">{fc.name}</span>
                          <span className="font-semibold text-blue-600 text-sm">{formatCurrency(fc.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {selectedDay.subscriptions.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 text-purple-500" /> Renouvellements
                      </p>
                      {selectedDay.subscriptions.map(sub => (
                        <div key={sub.id} className="flex justify-between items-center py-1.5 border-b border-gray-50 last:border-0">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: sub.color }} />
                            <span className="text-sm">{sub.name}</span>
                          </div>
                          <span className="font-semibold text-purple-600 text-sm">{formatCurrency(sub.amount)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
