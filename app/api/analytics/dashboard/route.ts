import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { getLastNMonths, formatMonthShort } from '@/lib/utils/date'
import type { Alert } from '@/types/database'

export async function GET(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const year  = parseInt(searchParams.get('year')  ?? new Date().getFullYear().toString())
  const month = parseInt(searchParams.get('month') ?? (new Date().getMonth() + 1).toString())

  try {
    // ── Période courante ─────────────────────────────────────────────────────
    let { data: period } = await supabase
      .from('monthly_periods').select('*')
      .eq('user_id', user.id).eq('year', year).eq('month', month).single()

    if (!period) {
      const { data: np } = await supabase
        .from('monthly_periods')
        .insert({ user_id: user.id, year, month, status: 'open' })
        .select().single()
      period = np
    }
    if (!period) return NextResponse.json({ error: 'Erreur période' }, { status: 500 })

    // ── Données du mois ──────────────────────────────────────────────────────
    const [{ data: incomes }, { data: expenses }, { data: goals }] = await Promise.all([
      supabase.from('monthly_incomes').select('*').eq('period_id', period.id).eq('user_id', user.id),
      supabase.from('monthly_expenses').select('*').eq('period_id', period.id).eq('user_id', user.id),
      supabase.from('savings_goals').select('*').eq('user_id', user.id).eq('status', 'active'),
    ])

    const totalIncome   = (incomes   ?? []).reduce((s, i) => s + Number(i.amount), 0)
    const totalExpenses = (expenses  ?? []).reduce((s, e) => s + Number(e.amount), 0)
    const balance       = totalIncome - totalExpenses
    const savingsRate   = totalIncome > 0 ? (balance / totalIncome) * 100 : 0

    // ── Solde cumulatif ──────────────────────────────────────────────────────
    const { data: allPeriods } = await supabase
      .from('monthly_periods').select('id, year, month, total_income, total_expenses, balance')
      .eq('user_id', user.id)
      .or(`year.lt.${year},and(year.eq.${year},month.lt.${month})`)
      .order('year', { ascending: true }).order('month', { ascending: true })

    let previousBalance = 0
    for (const p of (allPeriods ?? [])) {
      if (p.balance !== null) {
        previousBalance += Number(p.balance)
      } else {
        const [{ data: pInc }, { data: pExp }] = await Promise.all([
          supabase.from('monthly_incomes').select('amount').eq('period_id', p.id),
          supabase.from('monthly_expenses').select('amount').eq('period_id', p.id),
        ])
        previousBalance += (pInc??[]).reduce((s:number,i:any)=>s+Number(i.amount),0)
                         - (pExp??[]).reduce((s:number,e:any)=>s+Number(e.amount),0)
      }
    }
    const cumulativeBalance = previousBalance + balance

    // ── Tendance 6 mois ──────────────────────────────────────────────────────
    const last6 = getLastNMonths(6)
    const monthlyTrend = await Promise.all(last6.map(async ({ year: y, month: m }) => {
      const { data: p } = await supabase
        .from('monthly_periods').select('id').eq('user_id', user.id).eq('year', y).eq('month', m).single()
      if (!p) return { month: formatMonthShort(y, m), income: 0, expenses: 0 }
      const [{ data: inc }, { data: exp }] = await Promise.all([
        supabase.from('monthly_incomes').select('amount').eq('period_id', p.id),
        supabase.from('monthly_expenses').select('amount').eq('period_id', p.id),
      ])
      return {
        month: formatMonthShort(y, m),
        income:   (inc??[]).reduce((s:number,i:any)=>s+Number(i.amount),0),
        expenses: (exp??[]).reduce((s:number,e:any)=>s+Number(e.amount),0),
      }
    }))

    // ── Catégories ───────────────────────────────────────────────────────────
    const COLORS = ['#3b82f6','#10b981','#f59e0b','#ef4444','#8b5cf6','#ec4899','#14b8a6','#f97316']
    const ICONS:Record<string,string> = {
      'Logement':'🏠','Alimentation':'🛒','Transport':'🚗','Santé':'💊',
      'Loisirs':'🎮','Abonnements':'📺','Restaurants':'🍽️','Virements':'💸',
      'Frais bancaires':'🏦','Autre':'➕',
    }
    const catMap:Record<string,{total:number;color:string;icon:string}> = {}
    ;(expenses??[]).forEach(e => {
      const cat = e.category_id ?? 'Autre'
      if (!catMap[cat]) catMap[cat] = { total:0, color:COLORS[Object.keys(catMap).length%COLORS.length], icon:ICONS[cat]??'➕' }
      catMap[cat].total += Number(e.amount)
    })
    const expensesByCategory = Object.entries(catMap)
      .map(([category, data]) => ({ category, ...data }))
      .sort((a, b) => b.total - a.total)

    // ── Alertes ──────────────────────────────────────────────────────────────
    const alerts: Alert[] = []
    if (balance < 0) {
      alerts.push({ type:'overdraft_risk', title:'Risque de découvert', message:`Vos dépenses dépassent vos revenus de ${Math.abs(balance).toFixed(2)}€ ce mois.`, severity:'high' })
    } else if (savingsRate < 5 && totalIncome > 0) {
      alerts.push({ type:'savings_drop', title:'Taux d\'épargne faible', message:`Vous n\'épargnez que ${savingsRate.toFixed(1)}% de vos revenus.`, severity:'medium' })
    }
    const bigExpense = (expenses??[]).find(e => Number(e.amount) > totalIncome * 0.5)
    if (bigExpense && totalIncome > 0) {
      alerts.push({ type:'anomaly', title:'Dépense importante', message:`"${bigExpense.name}" représente ${Math.round((Number(bigExpense.amount)/totalIncome)*100)}% de vos revenus.`, severity:'medium' })
    }

    // ── Toutes les dépenses triées ───────────────────────────────────────────
    const allExpensesSorted = (expenses ?? [])
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    return NextResponse.json({
      period, totalIncome, totalExpenses, balance, savingsRate,
      cumulativeBalance, previousMonthBalance: previousBalance,
      // 8 dernières pour le widget "Dernières dépenses"
      recentExpenses: allExpensesSorted.slice(0, 8),
      // TOUTES les dépenses pour le drill-down par catégorie
      allExpenses: allExpensesSorted,
      incomeList: incomes ?? [],
      expensesByCategory, monthlyTrend,
      savingsGoals: goals ?? [],
      alerts,
    })

  } catch (error) {
    console.error('Dashboard error:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
