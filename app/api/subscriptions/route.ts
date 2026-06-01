import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .order('renewal_date', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}

export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { name, amount, frequency, category_id, renewal_date, notes, color, icon } = body

  if (!name || !amount || !renewal_date) {
    return NextResponse.json({ error: 'Champs obligatoires manquants' }, { status: 400 })
  }

  const { data, error } = await supabase
    .from('subscriptions')
    .insert({
      user_id: user.id,
      name, amount: parseFloat(amount),
      frequency: frequency ?? 'monthly',
      category_id: category_id ?? null,
      renewal_date,
      notes: notes ?? null,
      color: color ?? '#6366f1',
      icon: icon ?? 'CreditCard',
      is_active: true,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Notification si renouvellement dans 3 jours
  const renewDate = new Date(renewal_date)
  const today = new Date()
  const diffDays = Math.ceil((renewDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
  if (diffDays <= 3 && diffDays >= 0) {
    await supabase.from('notifications').insert({
      user_id: user.id,
      type: 'subscription_renewal',
      title: `Renouvellement imminent : ${name}`,
      message: `Votre abonnement "${name}" se renouvelle ${diffDays === 0 ? "aujourd'hui" : `dans ${diffDays} jour${diffDays > 1 ? 's' : ''}`} pour ${amount}€.`,
      data: { subscription_id: data.id },
    })
  }

  return NextResponse.json(data, { status: 201 })
}
