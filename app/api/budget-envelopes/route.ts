import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const year = parseInt(searchParams.get('year') ?? String(new Date().getFullYear()))
  const month = parseInt(searchParams.get('month') ?? String(new Date().getMonth() + 1))

  // Enveloppes du mois
  const { data: envelopes, error } = await supabase
    .from('budget_envelopes')
    .select('*')
    .eq('user_id', user.id)
    .eq('year', year)
    .eq('month', month)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Dépenses réelles par catégorie pour ce mois
  const { data: period } = await supabase
    .from('monthly_periods')
    .select('id')
    .eq('user_id', user.id)
    .eq('year', year)
    .eq('month', month)
    .single()

  let spendingByCategory: Record<string, number> = {}
  if (period) {
    const { data: expenses } = await supabase
      .from('monthly_expenses')
      .select('category_id, amount')
      .eq('period_id', period.id)
      .eq('user_id', user.id)

    for (const e of expenses ?? []) {
      const cat = e.category_id ?? 'Autre'
      spendingByCategory[cat] = (spendingByCategory[cat] ?? 0) + (e.amount ?? 0)
    }
  }

  const enriched = (envelopes ?? []).map(env => ({
    ...env,
    spent: spendingByCategory[env.category_id] ?? 0,
    percentage: Math.min(100, Math.round(((spendingByCategory[env.category_id] ?? 0) / env.amount_limit) * 100)),
  }))

  return NextResponse.json(enriched)
}

export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { category_id, month, year, amount_limit } = body

  if (!category_id || !month || !year || !amount_limit) {
    return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('budget_envelopes')
    .upsert({
      user_id: user.id,
      category_id,
      month: parseInt(month),
      year: parseInt(year),
      amount_limit: parseFloat(amount_limit),
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,category_id,year,month' })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
