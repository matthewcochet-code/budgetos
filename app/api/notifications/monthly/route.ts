// app/api/notifications/monthly/route.ts
// Peut être appelé manuellement ou via CRON Supabase

import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { sendMonthlySummary } from '@/lib/services/email.service'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json().catch(() => ({}))
  const year = body.year ?? new Date().getFullYear()
  const month = body.month ?? new Date().getMonth() + 1

  // Récupérer les infos utilisateur
  const [{ data: profile }, { data: authUser }] = await Promise.all([
    supabase.from('profiles').select('name').eq('id', user.id).single(),
    supabase.auth.getUser(),
  ])

  const email = authUser.user?.email
  if (!email) return NextResponse.json({ error: 'Email utilisateur introuvable' }, { status: 400 })

  // Récupérer les données du mois
  const { data: period } = await supabase
    .from('monthly_periods')
    .select('id')
    .eq('user_id', user.id)
    .eq('year', year)
    .eq('month', month)
    .single()

  if (!period) {
    return NextResponse.json({ error: 'Période non trouvée' }, { status: 404 })
  }

  const [{ data: incomes }, { data: expenses }] = await Promise.all([
    supabase.from('monthly_incomes').select('amount').eq('period_id', period.id),
    supabase.from('monthly_expenses').select('amount, category_id').eq('period_id', period.id),
  ])

  const totalIncome = (incomes ?? []).reduce((s, i) => s + i.amount, 0)
  const totalExpenses = (expenses ?? []).reduce((s, e) => s + e.amount, 0)
  const balance = totalIncome - totalExpenses
  const savingsRate = totalIncome > 0 ? Math.max(0, (balance / totalIncome) * 100) : 0

  // Top catégories
  const catMap: Record<string, number> = {}
  ;(expenses ?? []).forEach(e => {
    const cat = e.category_id ?? 'Autre'
    catMap[cat] = (catMap[cat] ?? 0) + e.amount
  })
  const topCategories = Object.entries(catMap)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5)

  // Envoyer l'email
  const result = await sendMonthlySummary({
    userName: profile?.name ?? email.split('@')[0],
    email,
    year, month,
    totalIncome, totalExpenses, balance, savingsRate,
    topCategories,
    appUrl: process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000',
  })

  // Logger l'envoi
  if (result.success) {
    await supabase.from('notification_logs').insert({
      user_id: user.id,
      type: 'monthly_summary',
      email_to: email,
      subject: `Résumé mensuel`,
      status: 'sent',
      resend_id: result.id,
      period_year: year,
      period_month: month,
    })
  }

  if (!result.success) {
    return NextResponse.json({ error: 'Erreur d\'envoi email', details: result.error }, { status: 500 })
  }

  return NextResponse.json({ success: true, emailId: result.id })
}
