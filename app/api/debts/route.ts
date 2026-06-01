import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { data, error } = await supabase
    .from('debts')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { name, initial_capital, remaining_capital, interest_rate, monthly_payment, end_date, category, notes } = body

  if (!name || !initial_capital || !monthly_payment) {
    return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('debts')
    .insert({
      user_id: user.id,
      name,
      initial_capital: parseFloat(initial_capital),
      remaining_capital: parseFloat(remaining_capital ?? initial_capital),
      interest_rate: parseFloat(interest_rate ?? '0'),
      monthly_payment: parseFloat(monthly_payment),
      end_date: end_date ?? null,
      category: category ?? 'other',
      notes: notes ?? null,
      is_active: true,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
