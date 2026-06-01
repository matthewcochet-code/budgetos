import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  // Récupère le foyer de l'utilisateur (créé ou rejoint)
  const { data: memberRow } = await supabase
    .from('household_members')
    .select('household_id, role')
    .eq('user_id', user.id)
    .single()

  if (!memberRow) return NextResponse.json({ household: null, members: [], expenses: [] })

  const [{ data: household }, { data: members }, { data: expenses }] = await Promise.all([
    supabase.from('households').select('*').eq('id', memberRow.household_id).single(),
    supabase
      .from('household_members')
      .select('id, user_id, role, joined_at, profiles(name, email)')
      .eq('household_id', memberRow.household_id),
    supabase
      .from('household_expenses')
      .select('*')
      .eq('household_id', memberRow.household_id)
      .order('date', { ascending: false })
      .limit(50),
  ])

  return NextResponse.json({
    household,
    members: members ?? [],
    expenses: expenses ?? [],
    myRole: memberRow.role,
  })
}

export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { name } = await request.json()
  if (!name) return NextResponse.json({ error: 'Nom requis' }, { status: 400 })

  // Créer le foyer
  const { data: household, error } = await supabase
    .from('households')
    .insert({ name, created_by: user.id })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Ajouter le créateur comme admin
  await supabase.from('household_members').insert({
    household_id: household.id,
    user_id: user.id,
    role: 'admin',
  })

  return NextResponse.json(household, { status: 201 })
}
