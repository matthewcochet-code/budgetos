import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

// POST /api/famille/join — rejoindre avec un code d'invitation
export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { invite_code } = await request.json()
  if (!invite_code) return NextResponse.json({ error: 'Code requis' }, { status: 400 })

  // Trouver le foyer par code
  const { data: household } = await supabase
    .from('households')
    .select('id, name')
    .eq('invite_code', invite_code.trim().toLowerCase())
    .single()

  if (!household) {
    return NextResponse.json({ error: 'Code d\'invitation invalide' }, { status: 404 })
  }

  // Vérifier que l'user n'est pas déjà membre
  const { data: existing } = await supabase
    .from('household_members')
    .select('id')
    .eq('household_id', household.id)
    .eq('user_id', user.id)
    .single()

  if (existing) {
    return NextResponse.json({ error: 'Vous êtes déjà membre de ce foyer' }, { status: 409 })
  }

  // Rejoindre
  await supabase.from('household_members').insert({
    household_id: household.id,
    user_id: user.id,
    role: 'member',
  })

  return NextResponse.json({ household })
}
