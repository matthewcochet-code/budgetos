import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { getLastNMonths, formatMonthShort } from '@/lib/utils/date'

interface ScoreBreakdown {
  savings:    { score: number; weight: number; value: number; label: string }
  charges:    { score: number; weight: number; value: number; label: string }
  patrimony:  { score: number; weight: number; value: number; label: string }
  regularity: { score: number; weight: number; value: number; label: string }
}

function calcMonthScore(income: number, expenses: number, fixedChargesTotal: number, savingsRate: number): ScoreBreakdown {
  // 1. Taux d'épargne (40%) — 20%+ = 100pts, 0% = 0pts, proportionnel entre
  const savingsScore = income > 0
    ? Math.min(100, Math.round((savingsRate / 20) * 100))
    : 0

  // 2. Ratio charges/revenus (30%) — <30% = 100pts, >80% = 0pts
  const chargesRatio = income > 0 ? (fixedChargesTotal / income) * 100 : 100
  const chargesScore = Math.max(0, Math.min(100, Math.round(((80 - chargesRatio) / 50) * 100)))

  return {
    savings:    { score: savingsScore,  weight: 0.40, value: savingsRate,  label: `${Math.round(savingsRate)}% d'épargne` },
    charges:    { score: chargesScore,  weight: 0.30, value: chargesRatio, label: `${Math.round(chargesRatio)}% charges/revenus` },
    patrimony:  { score: 0,             weight: 0.20, value: 0,            label: 'Calculé sur 6 mois' },
    regularity: { score: 0,             weight: 0.10, value: 0,            label: 'Calculé sur 6 mois' },
  }
}

export async function GET(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const year  = parseInt(searchParams.get('year')  ?? new Date().getFullYear().toString())
  const month = parseInt(searchParams.get('month') ?? (new Date().getMonth() + 1).toString())

  // Données des 6 derniers mois pour la régularité et l'évolution patrimoine
  const last6 = getLastNMonths(6)

  const monthsData = await Promise.all(last6.map(async ({ year: y, month: m }) => {
    const { data: period } = await supabase
      .from('monthly_periods').select('id').eq('user_id', user.id).eq('year', y).eq('month', m).single()
    if (!period) return { year: y, month: m, income: 0, expenses: 0, balance: 0, label: formatMonthShort(y, m) }
    const [{ data: inc }, { data: exp }] = await Promise.all([
      supabase.from('monthly_incomes').select('amount').eq('period_id', period.id),
      supabase.from('monthly_expenses').select('amount').eq('period_id', period.id),
    ])
    const income   = (inc ?? []).reduce((s, i) => s + Number(i.amount), 0)
    const expenses = (exp ?? []).reduce((s, e) => s + Number(e.amount), 0)
    return { year: y, month: m, income, expenses, balance: income - expenses, label: formatMonthShort(y, m) }
  }))

  // Charges fixes courantes
  const { data: fixedCharges } = await supabase
    .from('fixed_charges').select('current_amount').eq('user_id', user.id).eq('is_active', true)
  const fixedChargesTotal = (fixedCharges ?? []).reduce((s, fc) => s + Number(fc.current_amount), 0)

  // Patrimoine : variation sur 6 mois
  const { data: assets } = await supabase
    .from('assets').select('current_value, buy_price, quantity').eq('user_id', user.id).eq('is_active', true)
  const totalPatrimony = (assets ?? []).reduce((s, a) => s + Number(a.current_value ?? 0), 0)
  const totalCost      = (assets ?? []).reduce((s, a) => s + Number((a.buy_price ?? 0) * (a.quantity ?? 1)), 0)
  const patrimonyPnl   = totalCost > 0 ? ((totalPatrimony - totalCost) / totalCost) * 100 : 0

  // Mois courant
  const currentMonthData = monthsData.find(m => m.year === year && m.month === month) ?? monthsData[monthsData.length - 1]
  const { income, expenses } = currentMonthData
  const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0

  // Score taux d'épargne (40%)
  const savingsScore = income > 0 ? Math.min(100, Math.round((Math.max(0, savingsRate) / 20) * 100)) : 0

  // Score charges/revenus (30%)
  const chargesRatio = income > 0 ? (fixedChargesTotal / income) * 100 : 100
  const chargesScore = Math.max(0, Math.min(100, Math.round(((80 - Math.min(80, chargesRatio)) / 50) * 100)))

  // Score patrimoine (20%) — PnL positif = bon signe
  const patrimonyScore = totalPatrimony > 0
    ? Math.min(100, Math.max(0, Math.round(50 + patrimonyPnl * 2)))
    : 50 // neutre si pas d'actifs

  // Score régularité (10%) — faible variance des revenus sur 6 mois
  const activeMonths = monthsData.filter(m => m.income > 0)
  const regularityScore = (() => {
    if (activeMonths.length < 2) return 50
    const avg  = activeMonths.reduce((s, m) => s + m.income, 0) / activeMonths.length
    const variance = activeMonths.reduce((s, m) => s + Math.pow(m.income - avg, 2), 0) / activeMonths.length
    const cv = avg > 0 ? Math.sqrt(variance) / avg : 1  // coefficient de variation
    return Math.max(0, Math.min(100, Math.round((1 - cv) * 100)))
  })()

  // Score global pondéré
  const globalScore = Math.round(
    savingsScore   * 0.40 +
    chargesScore   * 0.30 +
    patrimonyScore * 0.20 +
    regularityScore * 0.10
  )

  const breakdown: ScoreBreakdown = {
    savings:    { score: savingsScore,    weight: 0.40, value: Math.round(savingsRate),   label: `${Math.round(savingsRate)}% d'épargne` },
    charges:    { score: chargesScore,    weight: 0.30, value: Math.round(chargesRatio),  label: `${Math.round(chargesRatio)}% charges/revenus` },
    patrimony:  { score: patrimonyScore,  weight: 0.20, value: Math.round(patrimonyPnl),  label: totalPatrimony > 0 ? `PnL ${patrimonyPnl >= 0 ? '+' : ''}${Math.round(patrimonyPnl)}%` : 'Aucun actif' },
    regularity: { score: regularityScore, weight: 0.10, value: activeMonths.length,       label: `${activeMonths.length} mois actifs / 6` },
  }

  // Historique du score sur 6 mois
  const history = monthsData.map(m => {
    const sr = m.income > 0 ? Math.max(0, (m.income - m.expenses) / m.income * 100) : 0
    const ss = m.income > 0 ? Math.min(100, Math.round((sr / 20) * 100)) : 0
    const cr = m.income > 0 ? (fixedChargesTotal / m.income) * 100 : 100
    const cs = Math.max(0, Math.min(100, Math.round(((80 - Math.min(80, cr)) / 50) * 100)))
    const score = Math.round(ss * 0.40 + cs * 0.30 + patrimonyScore * 0.20 + regularityScore * 0.10)
    return { label: m.label, score, income: m.income, expenses: m.expenses }
  })

  const status = globalScore >= 70 ? 'good' : globalScore >= 45 ? 'average' : 'poor'
  const statusLabel = globalScore >= 70 ? 'Bonne santé' : globalScore >= 45 ? 'À améliorer' : 'Attention requise'

  const tips: string[] = []
  if (savingsScore < 50 && income > 0)   tips.push(`Votre taux d'épargne de ${Math.round(savingsRate)}% est faible. Visez 20%.`)
  if (chargesScore < 50)  tips.push(`Vos charges fixes représentent ${Math.round(chargesRatio)}% de vos revenus. Essayez de descendre sous 30%.`)
  if (patrimonyScore < 50 && totalPatrimony > 0) tips.push('Votre patrimoine est en perte. Réévaluez votre allocation.')
  if (regularityScore < 50) tips.push('Vos revenus sont irréguliers. Une diversification peut aider.')
  if (tips.length === 0) tips.push('Excellent profil financier ! Continuez sur cette lancée.')

  return NextResponse.json({
    score: globalScore,
    status,
    statusLabel,
    breakdown,
    history,
    tips,
    meta: { income, expenses, fixedChargesTotal, savingsRate: Math.round(savingsRate), totalPatrimony }
  })
}
