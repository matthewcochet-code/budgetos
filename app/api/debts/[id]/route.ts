import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()

  // Convertir les champs numériques si présents
  const update: Record<string, unknown> = { updated_at: new Date().toISOString() }
  if (body.remaining_capital !== undefined) update.remaining_capital = parseFloat(body.remaining_capital)
  if (body.interest_rate !== undefined) update.interest_rate = parseFloat(body.interest_rate)
  if (body.monthly_payment !== undefined) update.monthly_payment = parseFloat(body.monthly_payment)
  if (body.name !== undefined) update.name = body.name
  if (body.end_date !== undefined) update.end_date = body.end_date
  if (body.category !== undefined) update.category = body.category
  if (body.notes !== undefined) update.notes = body.notes
  if (body.is_active !== undefined) update.is_active = body.is_active

  const { data, error } = await supabase
    .from('debts')
    .update(update)
    .eq('id', params.id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(_: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { error } = await supabase
    .from('debts')
    .delete()
    .eq('id', params.id)
    .eq('user_id', user.id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ success: true })
}
