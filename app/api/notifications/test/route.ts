// app/api/notifications/test/route.ts

import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { sendTestEmail } from '@/lib/services/email.service'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const email = user.email
  if (!email) return NextResponse.json({ error: 'Email introuvable' }, { status: 400 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('name')
    .eq('id', user.id)
    .single()

  const result = await sendTestEmail(email, profile?.name ?? email.split('@')[0])

  if (!result.success) {
    return NextResponse.json({
      error: 'Envoi échoué. Vérifiez votre clé RESEND_API_KEY dans .env.local',
      details: String(result.error),
    }, { status: 500 })
  }

  // Logger
  await supabase.from('notification_logs').insert({
    user_id: user.id,
    type: 'test',
    email_to: email,
    subject: 'Test de configuration email',
    status: 'sent',
    resend_id: result.id,
  })

  return NextResponse.json({ success: true, message: `Email de test envoyé à ${email}` })
}
