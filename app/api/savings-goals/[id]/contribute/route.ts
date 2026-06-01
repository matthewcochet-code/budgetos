// Placer dans app/api/savings-goals/[id]/contribute/route.ts

import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { amount, notes } = body

  if (!amount || parseFloat(amount) <= 0) {
    return NextResponse.json({ error: 'Montant invalide' }, { status: 400 })
  }

  // Récupérer l'objectif
  const { data: goal } = await supabase
    .from('savings_goals')
    .select('*')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single()

  if (!goal) return NextResponse.json({ error: 'Objectif non trouvé' }, { status: 404 })

  // Ajouter la contribution
  await supabase.from('goal_contributions').insert({
    goal_id: params.id,
    amount: parseFloat(amount),
    notes: notes ?? null,
    date: new Date().toISOString(),
  })

  // Mettre à jour le montant actuel
  const newAmount = goal.current_amount + parseFloat(amount)
  const newStatus = newAmount >= goal.target_amount ? 'completed' : 'active'

  const { data: updated, error } = await supabase
    .from('savings_goals')
    .update({ current_amount: newAmount, status: newStatus })
    .eq('id', params.id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(updated)
}
