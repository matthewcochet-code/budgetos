import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const year = parseInt(searchParams.get('year') ?? '')
  const month = parseInt(searchParams.get('month') ?? '')

  const { data: period } = await supabase
    .from('monthly_periods')
    .select('id')
    .eq('user_id', user.id)
    .eq('year', year)
    .eq('month', month)
    .single()

  if (!period) return NextResponse.json([])

  const { data, error } = await supabase
    .from('monthly_expenses')
    .select('*')
    .eq('period_id', period.id)
    .eq('user_id', user.id)
    .order('date', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { name, amount, category, date, notes, year, month } = body

  if (!name || !amount || !date || !year || !month) {
    return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 })
  }

  // Obtenir ou créer la période
  let { data: period } = await supabase
    .from('monthly_periods')
    .select('id')
    .eq('user_id', user.id)
    .eq('year', year)
    .eq('month', month)
    .single()

  if (!period) {
    const { data: newPeriod } = await supabase
      .from('monthly_periods')
      .insert({ user_id: user.id, year, month, status: 'open' })
      .select()
      .single()
    period = newPeriod
  }

  if (!period) return NextResponse.json({ error: 'Erreur création période' }, { status: 500 })

  const { data, error } = await supabase
    .from('monthly_expenses')
    .insert({
      period_id: period.id,
      user_id: user.id,
      name, amount,
      category_id: category ?? 'Autre',
      date,
      notes: notes ?? null,
      source: 'manual',
      is_recurring: false,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
