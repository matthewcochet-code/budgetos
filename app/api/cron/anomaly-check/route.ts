import { NextResponse, type NextRequest } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { Resend } from 'resend'
import { renderToStaticMarkup } from 'react-dom/server'
import { AnomalyAlertEmail } from '@/emails/AnomalyAlert'
import React from 'react'

const resend = new Resend(process.env.RESEND_API_KEY)

// Appelé quotidiennement via Supabase pg_cron
export async function POST(request: NextRequest) {
  const secret = request.headers.get('x-cron-secret')
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
  }

  const supabase = createServiceClient()
  const now = new Date()
  const year  = now.getFullYear()
  const month = now.getMonth() + 1

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, name, email, notification_anomaly')
    .eq('notification_anomaly', true)

  if (!profiles?.length) return NextResponse.json({ checked: 0 })

  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  let alertsSent = 0

  for (const profile of profiles) {
    const { data: period } = await supabase
      .from('monthly_periods').select('id')
      .eq('user_id', profile.id).eq('year', year).eq('month', month).single()
    if (!period) continue

    const [{ data: incomes }, { data: expenses }] = await Promise.all([
      supabase.from('monthly_incomes').select('amount').eq('period_id', period.id),
      supabase.from('monthly_expenses').select('amount, category_id, name').eq('period_id', period.id),
    ])

    const totalIncome   = (incomes   ?? []).reduce((s: number, i: any) => s + i.amount, 0)
    const totalExpenses = (expenses  ?? []).reduce((s: number, e: any) => s + e.amount, 0)
    const balance       = totalIncome - totalExpenses
    const daysInMonth   = new Date(year, month, 0).getDate()
    const dayOfMonth    = now.getDate()
    const projectedExpenses = totalExpenses * (daysInMonth / dayOfMonth)

    // Détection risque de découvert
    if (projectedExpenses > totalIncome * 0.95 && dayOfMonth > 10) {
      // Vérifier qu'on n'a pas déjà envoyé cette alerte ce mois
      const { data: existingNotif } = await supabase
        .from('notifications')
        .select('id')
        .eq('user_id', profile.id)
        .eq('type', 'overdraft_risk')
        .gte('created_at', `${year}-${month.toString().padStart(2,'0')}-01`)
        .single()

      if (!existingNotif) {
        await supabase.from('notifications').insert({
          user_id: profile.id,
          type: 'overdraft_risk',
          title: 'Risque de découvert',
          message: `Au rythme actuel, vos dépenses pourraient atteindre ${projectedExpenses.toFixed(2)}€ ce mois.`,
          data: { projectedExpenses, totalIncome, year, month },
        })

        if (profile.notification_anomaly && process.env.RESEND_API_KEY) {
          const html = renderToStaticMarkup(
            React.createElement(AnomalyAlertEmail, {
              userName: profile.name ?? 'Utilisateur',
              alertType: 'overdraft_risk',
              title: 'Risque de découvert détecté',
              message: `Au rythme actuel, vos dépenses pourraient atteindre ${projectedExpenses.toFixed(2)}€ ce mois pour ${totalIncome.toFixed(2)}€ de revenus.`,
              appUrl,
            })
          )
          await resend.emails.send({
            from: process.env.RESEND_FROM_EMAIL ?? 'BudgetOS <noreply@budgetos.app>',
            to: profile.email,
            subject: '🚨 BudgetOS — Risque de découvert détecté',
            html: `<!DOCTYPE html><html><body>${html}</body></html>`,
          })
          alertsSent++
        }
      }
    }

    // Détection dépense anormalement élevée (> 40% du revenu mensuel)
    const bigExpense = (expenses ?? []).find((e: any) => e.amount > totalIncome * 0.4 && totalIncome > 0)
    if (bigExpense) {
      const { data: existingNotif } = await supabase
        .from('notifications')
        .select('id')
        .eq('user_id', profile.id)
        .eq('type', 'anomaly')
        .contains('data', { expense_name: bigExpense.name })
        .single()

      if (!existingNotif) {
        await supabase.from('notifications').insert({
          user_id: profile.id,
          type: 'anomaly',
          title: 'Dépense inhabituelle',
          message: `"${bigExpense.name}" représente ${Math.round((bigExpense.amount / totalIncome) * 100)}% de vos revenus mensuels.`,
          data: { expense_name: bigExpense.name, amount: bigExpense.amount, year, month },
        })
      }
    }
  }

  return NextResponse.json({ checked: profiles.length, alertsSent })
}
