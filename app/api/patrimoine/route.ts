import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { data, error } = await supabase
    .from('assets')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('type')
    .order('current_value', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { type, name, symbol, quantity, buy_price, current_value, currency, notes } = body

  if (!type || !name || current_value === undefined) {
    return NextResponse.json({ error: 'type, name et current_value requis' }, { status: 400 })
  }

  const { data: asset, error } = await supabase
    .from('assets')
    .insert({
      user_id: user.id,
      type, name,
      symbol:        symbol ?? null,
      quantity:      quantity ?? null,
      buy_price:     buy_price ?? null,
      current_value: parseFloat(current_value),
      currency:      currency ?? 'EUR',
      notes:         notes ?? null,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Enregistrer la première valorisation
  await supabase.from('asset_valuations').insert({
    asset_id: asset.id,
    value: parseFloat(current_value),
  })

  return NextResponse.json(asset, { status: 201 })
}
