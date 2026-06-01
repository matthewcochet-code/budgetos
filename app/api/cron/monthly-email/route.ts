import { NextResponse, type NextRequest } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { Resend } from 'resend'
import { renderToStaticMarkup } from 'react-dom/server'
import { MonthlySummaryEmail } from '@/emails/MonthlySummary'
import React from 'react'

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(request: NextRequest) {
  const secret = request.headers.get('x-cron-secret')
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const supabase = createServiceClient()
  const now = new Date()
  const reportDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const year  = reportDate.getFullYear()
  const month = reportDate.getMonth() + 1

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, name, email, notification_monthly')
    .eq('notification_monthly', true)

  if (!profiles?.length) return NextResponse.json({ message: 'Aucun utilisateur à notifier', sent: 0 })

  const MONTHS_FR = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre']
  const monthLabel = `${MONTHS_FR[month - 1]} ${year}`
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

  let sent = 0
  let errors = 0

  for (const profile of profiles) {
    try {
      const { data: period } = await supabase
        .from('monthly_periods').select('id')
        .eq('user_id', profile.id).eq('year', year).eq('month', month).single()
      if (!period) continue

      const [{ data: incomes }, { data: expenses }] = await Promise.all([
        supabase.from('monthly_incomes').select('amount').eq('period_id', period.id),
        supabase.from('monthly_expenses').select('amount, category_id').eq('period_id', period.id),
      ])

      const totalIncome   = (incomes   ?? []).reduce((s: number, i: any) => s + i.amount, 0)
      const totalExpenses = (expenses  ?? []).reduce((s: number, e: any) => s + e.amount, 0)
      const balance       = totalIncome - totalExpenses
      const savingsRate   = totalIncome > 0 ? (balance / totalIncome) * 100 : 0

      const catMap: Record<string, number> = {}
      ;(expenses ?? []).forEach((e: any) => { const cat = e.category_id ?? 'Autre'; catMap[cat] = (catMap[cat] ?? 0) + e.amount })
      const sortedCats = Object.entries(catMap).sort((a, b) => b[1] - a[1])

      const alerts: { title: string; message: string }[] = []
      if (balance < 0) alerts.push({ title: 'Solde négatif', message: `Dépenses dépassées de ${Math.abs(balance).toFixed(2)}€` })
      if (savingsRate < 5 && totalIncome > 0) alerts.push({ title: 'Épargne faible', message: `Seulement ${savingsRate.toFixed(1)}% épargné` })

      const html = renderToStaticMarkup(
        React.createElement(MonthlySummaryEmail, {
          userName: profile.name ?? profile.email ?? 'Utilisateur',
          monthLabel, totalIncome, totalExpenses, balance,
          savingsRate: Math.round(savingsRate),
          topCategory: sortedCats[0]?.[0] ?? '',
          topCategoryAmount: sortedCats[0]?.[1] ?? 0,
          alerts, appUrl, year, month,
        })
      )

      await resend.emails.send({
        from: process.env.RESEND_FROM_EMAIL ?? 'BudgetOS <noreply@budgetos.app>',
        to: profile.email,
        subject: `📊 Votre résumé budget — ${monthLabel}`,
        html: `<!DOCTYPE html><html><body>${html}</body></html>`,
      })

      await supabase.from('profiles').update({ last_monthly_email_at: new Date().toISOString() }).eq('id', profile.id)
      sent++
    } catch (err) {
      console.error(`Email error for ${profile.email}:`, err)
      errors++
    }
  }

  return NextResponse.json({ sent, errors, total: profiles.length })
}
