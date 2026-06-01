import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const year = parseInt(searchParams.get('year') ?? new Date().getFullYear().toString())
  const prevYear = year - 1

  async function getYearData(y: number) {
    const { data: periods } = await supabase
      .from('monthly_periods')
      .select('id, year, month, total_income, total_expenses')
      .eq('user_id', user!.id)
      .eq('year', y)
      .order('month')

    const months = await Promise.all(
      Array.from({ length: 12 }, (_, i) => i + 1).map(async (month) => {
        const period = (periods ?? []).find(p => p.month === month)
        if (!period) return { month, income: 0, expenses: 0, balance: 0, savings_rate: 0 }

        const [{ data: inc }, { data: exp }] = await Promise.all([
          supabase.from('monthly_incomes').select('amount').eq('period_id', period.id),
          supabase.from('monthly_expenses').select('amount, category_id').eq('period_id', period.id),
        ])

        const income   = (inc ?? []).reduce((s, i) => s + Number(i.amount), 0)
        const expenses = (exp ?? []).reduce((s, e) => s + Number(e.amount), 0)
        const balance  = income - expenses

        // Dépenses par catégorie
        const byCategory: Record<string, number> = {}
        ;(exp ?? []).forEach(e => {
          const cat = e.category_id ?? 'Autre'
          byCategory[cat] = (byCategory[cat] ?? 0) + Number(e.amount)
        })

        return {
          month,
          income,
          expenses,
          balance,
          savings_rate: income > 0 ? Math.round((balance / income) * 100) : 0,
          by_category: byCategory,
        }
      })
    )

    const totalIncome   = months.reduce((s, m) => s + m.income, 0)
    const totalExpenses = months.reduce((s, m) => s + m.expenses, 0)
    const totalBalance  = totalIncome - totalExpenses
    const activeMonths  = months.filter(m => m.income > 0 || m.expenses > 0)
    const bestMonth     = activeMonths.reduce((best, m) => m.balance > (best?.balance ?? -Infinity) ? m : best, activeMonths[0] ?? null)
    const worstMonth    = activeMonths.reduce((worst, m) => m.balance < (worst?.balance ?? Infinity) ? m : worst, activeMonths[0] ?? null)

    // Catégories globales sur l'année
    const globalCategories: Record<string, number> = {}
    months.forEach(m => {
      Object.entries(m.by_category ?? {}).forEach(([cat, amt]) => {
        globalCategories[cat] = (globalCategories[cat] ?? 0) + amt
      })
    })
    const topCategories = Object.entries(globalCategories)
      .map(([name, total]) => ({ name, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6)

    return {
      year: y,
      months,
      totalIncome,
      totalExpenses,
      totalBalance,
      savingsRate: totalIncome > 0 ? Math.round((totalBalance / totalIncome) * 100) : 0,
      avgMonthlyExpenses: activeMonths.length > 0 ? totalExpenses / activeMonths.length : 0,
      bestMonth,
      worstMonth,
      topCategories,
      activeMonthsCount: activeMonths.length,
    }
  }

  const [current, previous] = await Promise.all([
    getYearData(year),
    getYearData(prevYear),
  ])

  // Comparaison N vs N-1
  const comparison = {
    income:   current.totalIncome   - previous.totalIncome,
    expenses: current.totalExpenses - previous.totalExpenses,
    balance:  current.totalBalance  - previous.totalBalance,
    incomePct:   previous.totalIncome   > 0 ? Math.round(((current.totalIncome   - previous.totalIncome)   / previous.totalIncome)   * 100) : null,
    expensesPct: previous.totalExpenses > 0 ? Math.round(((current.totalExpenses - previous.totalExpenses) / previous.totalExpenses) * 100) : null,
  }

  return NextResponse.json({ current, previous, comparison, year, prevYear })
}
