// Placer dans app/api/fixed-charges/[id]/versions/route.ts

import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  // Vérifier que la charge appartient à l'utilisateur
  const { data: charge } = await supabase
    .from('fixed_charges')
    .select('id')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single()

  if (!charge) return NextResponse.json({ error: 'Non trouvé' }, { status: 404 })

  const { data, error } = await supabase
    .from('fixed_charge_versions')
    .select('*')
    .eq('fixed_charge_id', params.id)
    .order('effective_from', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { amount, effective_from, reason } = body

  if (!amount || !effective_from) {
    return NextResponse.json({ error: 'Montant et date requis' }, { status: 400 })
  }

  // Vérifier que la charge appartient à l'utilisateur
  const { data: charge } = await supabase
    .from('fixed_charges')
    .select('id, current_amount')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single()

  if (!charge) return NextResponse.json({ error: 'Non trouvé' }, { status: 404 })

  // 1. Clore la version précédente
  const dayBefore = new Date(effective_from)
  dayBefore.setDate(dayBefore.getDate() - 1)

  await supabase
    .from('fixed_charge_versions')
    .update({ effective_to: dayBefore.toISOString() })
    .eq('fixed_charge_id', params.id)
    .is('effective_to', null)

  // 2. Créer la nouvelle version
  const { data: newVersion, error: versionError } = await supabase
    .from('fixed_charge_versions')
    .insert({
      fixed_charge_id: params.id,
      amount: parseFloat(amount),
      effective_from,
      reason: reason ?? null,
    })
    .select()
    .single()

  if (versionError) return NextResponse.json({ error: versionError.message }, { status: 500 })

  // 3. Mettre à jour le montant courant sur la charge
  await supabase
    .from('fixed_charges')
    .update({ current_amount: parseFloat(amount) })
    .eq('id', params.id)

  return NextResponse.json(newVersion, { status: 201 })
}
