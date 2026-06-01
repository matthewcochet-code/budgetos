import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const year  = parseInt(searchParams.get('year')  ?? new Date().getFullYear().toString())
  const month = parseInt(searchParams.get('month') ?? (new Date().getMonth() + 1).toString())

  // Période du mois
  const { data: period } = await supabase
    .from('monthly_periods')
    .select('id')
    .eq('user_id', user.id)
    .eq('year', year)
    .eq('month', month)
    .single()

  let expensesByDay: Record<number, { id: string; name: string; amount: number; category_id: string | null }[]> = {}
  let incomesByDay:  Record<number, { id: string; name: string; amount: number }[]> = {}

  if (period) {
    const [{ data: expenses }, { data: incomes }] = await Promise.all([
      supabase.from('monthly_expenses').select('id, name, amount, date, category_id').eq('period_id', period.id),
      supabase.from('monthly_incomes').select('id, name, amount, received_at').eq('period_id', period.id),
    ])

    for (const e of expenses ?? []) {
      const day = new Date(e.date).getDate()
      if (!expensesByDay[day]) expensesByDay[day] = []
      expensesByDay[day].push({ id: e.id, name: e.name, amount: e.amount, category_id: e.category_id })
    }

    for (const i of incomes ?? []) {
      if (!i.received_at) continue
      const day = new Date(i.received_at).getDate()
      if (!incomesByDay[day]) incomesByDay[day] = []
      incomesByDay[day].push({ id: i.id, name: i.name, amount: i.amount })
    }
  }

  // Charges fixes avec leur jour du mois
  const { data: fixedCharges } = await supabase
    .from('fixed_charges')
    .select('id, name, current_amount, day_of_month, category_id')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .not('day_of_month', 'is', null)

  const fixedByDay: Record<number, { id: string; name: string; amount: number }[]> = {}
  for (const fc of fixedCharges ?? []) {
    const day = fc.day_of_month
    if (day && day >= 1 && day <= 31) {
      if (!fixedByDay[day]) fixedByDay[day] = []
      fixedByDay[day].push({ id: fc.id, name: fc.name, amount: fc.current_amount })
    }
  }

  // Abonnements qui renouvellent ce mois
  const { data: subs } = await supabase
    .from('subscriptions')
    .select('id, name, amount, renewal_date, color')
    .eq('user_id', user.id)
    .eq('is_active', true)

  const subscriptionsByDay: Record<number, { id: string; name: string; amount: number; color: string }[]> = {}
  for (const sub of subs ?? []) {
    const d = new Date(sub.renewal_date)
    if (d.getMonth() + 1 === month) {
      const day = d.getDate()
      if (!subscriptionsByDay[day]) subscriptionsByDay[day] = []
      subscriptionsByDay[day].push({ id: sub.id, name: sub.name, amount: sub.amount, color: sub.color })
    }
  }

  // Résumés par jour
  const daysInMonth = new Date(year, month, 0).getDate()
  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const day = i + 1
    const exp = expensesByDay[day] ?? []
    const inc = incomesByDay[day] ?? []
    const fixed = fixedByDay[day] ?? []
    const subs = subscriptionsByDay[day] ?? []
    return {
      day,
      totalExpenses: exp.reduce((s, e) => s + e.amount, 0),
      totalIncome:   inc.reduce((s, i) => s + i.amount, 0),
      expenses: exp,
      incomes: inc,
      fixedCharges: fixed,
      subscriptions: subs,
      hasActivity: exp.length > 0 || inc.length > 0,
      hasUpcoming: fixed.length > 0 || subs.length > 0,
    }
  })

  return NextResponse.json({ days, year, month })
}
