// lib/services/email.service.ts
// Service d'envoi d'emails via Resend

import { Resend } from 'resend'
import { formatCurrency } from '@/lib/utils/currency'
import { formatMonthYear } from '@/lib/utils/date'

const resend = new Resend(process.env.RESEND_API_KEY)
const FROM = `${process.env.RESEND_FROM_NAME ?? 'BudgetOS'} <${process.env.RESEND_FROM_EMAIL ?? 'onboarding@resend.dev'}>`

// ── Types ────────────────────────────────────────────────────

interface MonthlySummaryData {
  userName: string
  email: string
  year: number
  month: number
  totalIncome: number
  totalExpenses: number
  balance: number
  savingsRate: number
  topCategories: { name: string; amount: number }[]
  appUrl: string
}

interface AlertData {
  userName: string
  email: string
  alertType: 'overdraft_risk' | 'anomaly' | 'goal_reached'
  title: string
  message: string
  appUrl: string
}

// ── Templates HTML ───────────────────────────────────────────

function baseLayout(content: string, title: string): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#f8f9fa; color:#1a1a1a; }
  .wrapper { max-width:600px; margin:0 auto; padding:24px 16px; }
  .card { background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 1px 3px rgba(0,0,0,0.08); }
  .header { background:#2563eb; padding:24px 28px; }
  .header-logo { font-size:22px; font-weight:600; color:#ffffff; letter-spacing:-0.5px; }
  .header-sub { font-size:13px; color:rgba(255,255,255,0.75); margin-top:4px; }
  .body { padding:28px; }
  .greeting { font-size:16px; font-weight:500; color:#1a1a1a; margin-bottom:20px; }
  .metric-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:20px 0; }
  .metric { background:#f8f9fa; border-radius:8px; padding:14px 16px; }
  .metric-label { font-size:11px; color:#6b7280; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:4px; }
  .metric-value { font-size:22px; font-weight:600; }
  .metric-income { color:#059669; }
  .metric-expense { color:#dc2626; }
  .metric-balance { color:#2563eb; }
  .metric-saving { color:#7c3aed; }
  .divider { border:none; border-top:1px solid #e5e7eb; margin:20px 0; }
  .section-title { font-size:13px; font-weight:600; color:#374151; text-transform:uppercase; letter-spacing:0.05em; margin-bottom:12px; }
  .cat-row { display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #f3f4f6; }
  .cat-name { font-size:14px; color:#374151; }
  .cat-amount { font-size:14px; font-weight:600; color:#dc2626; }
  .cta { display:block; background:#2563eb; color:#ffffff; text-decoration:none; text-align:center; padding:14px 24px; border-radius:8px; font-size:15px; font-weight:500; margin:24px 0; }
  .footer { padding:16px 28px; background:#f8f9fa; border-top:1px solid #e5e7eb; }
  .footer-text { font-size:12px; color:#9ca3af; text-align:center; line-height:1.6; }
  .alert-banner { padding:16px; border-radius:8px; margin-bottom:20px; }
  .alert-warning { background:#fffbeb; border-left:4px solid #f59e0b; }
  .alert-danger { background:#fef2f2; border-left:4px solid #ef4444; }
  .alert-success { background:#f0fdf4; border-left:4px solid #22c55e; }
  .alert-title { font-size:15px; font-weight:600; margin-bottom:4px; }
  .alert-msg { font-size:13px; color:#374151; line-height:1.5; }
</style>
</head>
<body>
<div class="wrapper">
  <div class="card">
    ${content}
    <div class="footer">
      <p class="footer-text">
        Cet email a été envoyé par BudgetOS · <a href="${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}" style="color:#6b7280">Accéder à l'app</a><br>
        Pour ne plus recevoir ces emails, rendez-vous dans Paramètres → Notifications.
      </p>
    </div>
  </div>
</div>
</body>
</html>`
}

function monthlySummaryTemplate(data: MonthlySummaryData): string {
  const periodLabel = formatMonthYear(data.year, data.month)
  const balanceClass = data.balance >= 0 ? 'metric-balance' : 'metric-expense'
  const balanceSign = data.balance >= 0 ? '+' : ''
  const topCatsHtml = data.topCategories.slice(0, 5).map(c => `
    <div class="cat-row">
      <span class="cat-name">${c.name}</span>
      <span class="cat-amount">${formatCurrency(c.amount)}</span>
    </div>
  `).join('')

  const savingTip = data.savingsRate >= 20
    ? `🎉 Excellent mois ! Vous épargnez ${data.savingsRate.toFixed(0)}% de vos revenus.`
    : data.savingsRate >= 10
      ? `👍 Bon mois. Objectif : atteindre 20% d'épargne le mois prochain.`
      : `⚠️ Taux d'épargne faible (${data.savingsRate.toFixed(0)}%). Essayez de réduire une dépense non essentielle.`

  const content = `
    <div class="header">
      <div class="header-logo">💰 BudgetOS</div>
      <div class="header-sub">Résumé du mois de ${periodLabel}</div>
    </div>
    <div class="body">
      <p class="greeting">Bonjour ${data.userName} 👋</p>
      <p style="font-size:14px;color:#6b7280;margin-bottom:20px">
        Voici le bilan financier de votre mois de <strong>${periodLabel}</strong>.
      </p>
      
      <div class="metric-grid">
        <div class="metric">
          <div class="metric-label">Revenus</div>
          <div class="metric-value metric-income">+${formatCurrency(data.totalIncome)}</div>
        </div>
        <div class="metric">
          <div class="metric-label">Dépenses</div>
          <div class="metric-value metric-expense">-${formatCurrency(data.totalExpenses)}</div>
        </div>
        <div class="metric">
          <div class="metric-label">Solde</div>
          <div class="metric-value ${balanceClass}">${balanceSign}${formatCurrency(data.balance)}</div>
        </div>
        <div class="metric">
          <div class="metric-label">Taux d'épargne</div>
          <div class="metric-value metric-saving">${data.savingsRate.toFixed(1)}%</div>
        </div>
      </div>

      <p style="font-size:13px;background:#f0f9ff;padding:12px;border-radius:8px;color:#1e40af;margin-bottom:20px">${savingTip}</p>

      ${data.topCategories.length > 0 ? `
        <hr class="divider">
        <p class="section-title">Top dépenses par catégorie</p>
        ${topCatsHtml}
      ` : ''}

      <a class="cta" href="${data.appUrl}/dashboard">Voir mon tableau de bord →</a>
    </div>
  `
  return baseLayout(content, `Résumé ${periodLabel} — BudgetOS`)
}

function alertTemplate(data: AlertData): string {
  const alertClass = data.alertType === 'overdraft_risk'
    ? 'alert-danger' : data.alertType === 'goal_reached'
      ? 'alert-success' : 'alert-warning'
  const emoji = data.alertType === 'overdraft_risk' ? '🚨' :
    data.alertType === 'goal_reached' ? '🎉' : '⚠️'

  const content = `
    <div class="header">
      <div class="header-logo">💰 BudgetOS</div>
      <div class="header-sub">Alerte budgétaire</div>
    </div>
    <div class="body">
      <p class="greeting">Bonjour ${data.userName} 👋</p>
      <div class="alert-banner ${alertClass}">
        <div class="alert-title">${emoji} ${data.title}</div>
        <div class="alert-msg">${data.message}</div>
      </div>
      <a class="cta" href="${data.appUrl}/dashboard">Voir mon tableau de bord →</a>
    </div>
  `
  return baseLayout(content, `${data.title} — BudgetOS`)
}

// ── Fonctions d'envoi ────────────────────────────────────────

export async function sendMonthlySummary(data: MonthlySummaryData) {
  const html = monthlySummaryTemplate(data)
  const periodLabel = formatMonthYear(data.year, data.month)
  
  try {
    const result = await resend.emails.send({
      from: FROM,
      to: data.email,
      subject: `📊 Résumé ${periodLabel} — Solde ${formatCurrency(data.balance)}`,
      html,
    })
    return { success: true, id: result.data?.id }
  } catch (error) {
    console.error('[Email] Monthly summary failed:', error)
    return { success: false, error }
  }
}

export async function sendAlert(data: AlertData) {
  const html = alertTemplate(data)
  
  try {
    const result = await resend.emails.send({
      from: FROM,
      to: data.email,
      subject: `${data.title} — BudgetOS`,
      html,
    })
    return { success: true, id: result.data?.id }
  } catch (error) {
    console.error('[Email] Alert failed:', error)
    return { success: false, error }
  }
}

export async function sendTestEmail(email: string, name: string) {
  try {
    const result = await resend.emails.send({
      from: FROM,
      to: email,
      subject: '✅ BudgetOS — Test de configuration email',
      html: baseLayout(`
        <div class="header">
          <div class="header-logo">💰 BudgetOS</div>
          <div class="header-sub">Test de configuration</div>
        </div>
        <div class="body">
          <p class="greeting">Bonjour ${name} 👋</p>
          <p style="font-size:14px;color:#374151;line-height:1.6;margin-bottom:20px">
            Votre configuration email est opérationnelle ! 🎉<br><br>
            Vous recevrez désormais les notifications suivantes :
          </p>
          <ul style="font-size:14px;color:#374151;padding-left:20px;line-height:2">
            <li>📊 Résumé mensuel (le 1er de chaque mois)</li>
            <li>🚨 Alerte risque de découvert</li>
            <li>⚠️ Dépense inhabituelle détectée</li>
            <li>🎯 Objectif d'épargne atteint</li>
          </ul>
          <a class="cta" href="${process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'}/dashboard">Accéder à BudgetOS →</a>
        </div>
      `, 'Test Email — BudgetOS'),
    })
    return { success: true, id: result.data?.id }
  } catch (error) {
    return { success: false, error }
  }
}
