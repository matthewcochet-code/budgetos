import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

// POST /api/famille/invite — ajouter une dépense commune
export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { household_id, name, amount, date, category_id, split_mode, notes } = body

  if (!household_id || !name || !amount) {
    return NextResponse.json({ error: 'Champs requis manquants' }, { status: 400 })
  }

  // Vérifier que l'user est bien membre
  const { data: member } = await supabase
    .from('household_members')
    .select('id')
    .eq('household_id', household_id)
    .eq('user_id', user.id)
    .single()

  if (!member) return NextResponse.json({ error: 'Non membre de ce foyer' }, { status: 403 })

  const { data, error } = await supabase
    .from('household_expenses')
    .insert({
      household_id,
      paid_by: user.id,
      name,
      amount: parseFloat(amount),
      date: date ?? new Date().toISOString(),
      category_id: category_id ?? null,
      split_mode: split_mode ?? 'equal',
      notes: notes ?? null,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
