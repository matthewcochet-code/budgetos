// app/api/analytics/comparison/route.ts

import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const m1 = searchParams.get('m1') // format: "2026-04"
  const m2 = searchParams.get('m2') // format: "2026-05"

  if (!m1 || !m2) {
    return NextResponse.json({ error: 'Deux périodes requises (m1 et m2)' }, { status: 400 })
  }

  const [y1, mo1] = m1.split('-').map(Number)
  const [y2, mo2] = m2.split('-').map(Number)

  async function getPeriodData(year: number, month: number) {
    const { data: period } = await supabase
      .from('monthly_periods')
      .select('id, status')
      .eq('user_id', user!.id)
      .eq('year', year)
      .eq('month', month)
      .single()

    if (!period) return null

    const [{ data: incomes }, { data: expenses }] = await Promise.all([
      supabase.from('monthly_incomes').select('amount, type').eq('period_id', period.id),
      supabase.from('monthly_expenses').select('amount, category_id, source').eq('period_id', period.id),
    ])

    const totalIncome = (incomes ?? []).reduce((s, i) => s + i.amount, 0)
    const totalExpenses = (expenses ?? []).reduce((s, e) => s + e.amount, 0)
    const balance = totalIncome - totalExpenses
    const savingsRate = totalIncome > 0 ? (balance / totalIncome) * 100 : 0

    // Par catégorie
    const byCategory: Record<string, number> = {}
    ;(expenses ?? []).forEach(e => {
      const cat = e.category_id ?? 'Autre'
      byCategory[cat] = (byCategory[cat] ?? 0) + e.amount
    })

    // Charges fixes vs variables
    const fixedExpenses = (expenses ?? []).filter(e => e.source === 'fixed_charge').reduce((s, e) => s + e.amount, 0)
    const variableExpenses = totalExpenses - fixedExpenses

    return {
      year, month,
      totalIncome, totalExpenses, balance, savingsRate,
      byCategory, fixedExpenses, variableExpenses,
      status: period.status,
    }
  }

  const [data1, data2] = await Promise.all([
    getPeriodData(y1, mo1),
    getPeriodData(y2, mo2),
  ])

  if (!data1 && !data2) {
    return NextResponse.json({ error: 'Aucune période trouvée' }, { status: 404 })
  }

  // Calculer les variations
  const diff = {
    income: data2 && data1 ? ((data2.totalIncome - data1.totalIncome) / (data1.totalIncome || 1)) * 100 : 0,
    expenses: data2 && data1 ? ((data2.totalExpenses - data1.totalExpenses) / (data1.totalExpenses || 1)) * 100 : 0,
    balance: data2 && data1 ? data2.balance - data1.balance : 0,
    savingsRate: data2 && data1 ? data2.savingsRate - data1.savingsRate : 0,
  }

  // Toutes les catégories des deux mois
  const allCategories = new Set([
    ...Object.keys(data1?.byCategory ?? {}),
    ...Object.keys(data2?.byCategory ?? {}),
  ])

  const categoryComparison = Array.from(allCategories).map(cat => ({
    category: cat,
    m1: data1?.byCategory[cat] ?? 0,
    m2: data2?.byCategory[cat] ?? 0,
    diff: ((data2?.byCategory[cat] ?? 0) - (data1?.byCategory[cat] ?? 0)),
  })).sort((a, b) => Math.max(b.m1, b.m2) - Math.max(a.m1, a.m2))

  return NextResponse.json({ period1: data1, period2: data2, diff, categoryComparison })
}
