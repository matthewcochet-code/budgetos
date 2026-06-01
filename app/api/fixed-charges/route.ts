import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { data, error } = await supabase
    .from('fixed_charges')
    .select('*, versions:fixed_charge_versions(*)')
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
  const { name, current_amount, day_of_month, category_id } = body

  if (!name || current_amount === undefined) {
    return NextResponse.json({ error: 'Nom et montant requis' }, { status: 400 })
  }

  // 1. Créer la charge fixe
  const { data: charge, error: chargeError } = await supabase
    .from('fixed_charges')
    .insert({
      user_id: user.id,
      name,
      current_amount: parseFloat(current_amount),
      day_of_month: day_of_month ?? null,
      category_id: category_id ?? null,
      is_active: true,
    })
    .select()
    .single()

  if (chargeError || !charge) {
    return NextResponse.json({ error: chargeError?.message ?? 'Erreur' }, { status: 500 })
  }

  // 2. Créer la première version (historique)
  const firstOfCurrentMonth = new Date()
  firstOfCurrentMonth.setDate(1)
  firstOfCurrentMonth.setHours(0, 0, 0, 0)

  await supabase.from('fixed_charge_versions').insert({
    fixed_charge_id: charge.id,
    amount: parseFloat(current_amount),
    effective_from: firstOfCurrentMonth.toISOString(),
    reason: 'Création initiale',
  })

  return NextResponse.json(charge, { status: 201 })
}
