import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { MONTHS_FR } from '@/lib/utils/date'

async function getPeriodData(supabase: any, userId: string, year: number, month: number) {
  const { data: period } = await supabase
    .from('monthly_periods').select('id').eq('user_id', userId).eq('year', year).eq('month', month).single()
  if (!period) return { label: `${MONTHS_FR[month-1]} ${year}`, totalIncome: 0, totalExpenses: 0, balance: 0, categories: [] }

  const [{ data: incomes }, { data: expenses }] = await Promise.all([
    supabase.from('monthly_incomes').select('amount').eq('period_id', period.id),
    supabase.from('monthly_expenses').select('amount, category_id').eq('period_id', period.id),
  ])

  const totalIncome = (incomes ?? []).reduce((s: number, i: any) => s + i.amount, 0)
  const totalExpenses = (expenses ?? []).reduce((s: number, e: any) => s + e.amount, 0)

  const catMap: Record<string, number> = {}
  ;(expenses ?? []).forEach((e: any) => {
    const cat = e.category_id ?? 'Autre'
    catMap[cat] = (catMap[cat] ?? 0) + e.amount
  })

  return {
    label: `${MONTHS_FR[month-1]} ${year}`,
    totalIncome, totalExpenses,
    balance: totalIncome - totalExpenses,
    categories: Object.entries(catMap).map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total),
  }
}

export async function GET(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const m1 = searchParams.get('m1') ?? ''
  const m2 = searchParams.get('m2') ?? ''

  const [y1, mo1] = m1.split('-').map(Number)
  const [y2, mo2] = m2.split('-').map(Number)

  if (!y1 || !mo1 || !y2 || !mo2) return NextResponse.json({ error: 'Paramètres invalides' }, { status: 400 })

  const [d1, d2] = await Promise.all([
    getPeriodData(supabase, user.id, y1, mo1),
    getPeriodData(supabase, user.id, y2, mo2),
  ])

  return NextResponse.json({ m1: d1, m2: d2 })
}
