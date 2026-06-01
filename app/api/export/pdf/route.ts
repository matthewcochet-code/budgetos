import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { renderToBuffer } from '@react-pdf/renderer'
import { MonthlyReportPdf } from '@/components/pdf/MonthlyReportPdf'
import { MONTHS_FR } from '@/lib/utils/date'
import React from 'react'

export async function GET(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const year  = parseInt(searchParams.get('year')  ?? new Date().getFullYear().toString())
  const month = parseInt(searchParams.get('month') ?? (new Date().getMonth() + 1).toString())

  // Récupérer les données
  const { data: period } = await supabase
    .from('monthly_periods').select('*').eq('user_id', user.id).eq('year', year).eq('month', month).single()

  if (!period) return NextResponse.json({ error: 'Période introuvable' }, { status: 404 })

  const [{ data: incomes }, { data: expenses }, { data: profile }] = await Promise.all([
    supabase.from('monthly_incomes').select('*').eq('period_id', period.id),
    supabase.from('monthly_expenses').select('*').eq('period_id', period.id).order('date'),
    supabase.from('profiles').select('name, email').eq('id', user.id).single(),
  ])

  const totalIncome   = (incomes   ?? []).reduce((s: number, i: any) => s + i.amount, 0)
  const totalExpenses = (expenses  ?? []).reduce((s: number, e: any) => s + e.amount, 0)
  const balance       = totalIncome - totalExpenses

  // Grouper par catégorie
  const catMap: Record<string, number> = {}
  ;(expenses ?? []).forEach((e: any) => {
    const cat = e.category_id ?? 'Autre'
    catMap[cat] = (catMap[cat] ?? 0) + e.amount
  })
  const categories = Object.entries(catMap)
    .map(([name, total]) => ({ name, total }))
    .sort((a, b) => b.total - a.total)

  try {
    const pdfBuffer = await renderToBuffer(
      React.createElement(MonthlyReportPdf, {
        userName: profile?.name ?? profile?.email ?? 'Utilisateur',
        year, month,
        monthLabel: `${MONTHS_FR[month - 1]} ${year}`,
        totalIncome, totalExpenses, balance,
        savingsRate: totalIncome > 0 ? Math.round((balance / totalIncome) * 100) : 0,
        incomes: (incomes ?? []) as any[],
        expenses: (expenses ?? []) as any[],
        categories,
      })
    )

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="budget-${year}-${month.toString().padStart(2,'0')}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    })
  } catch (err) {
    console.error('PDF generation error:', err)
    return NextResponse.json({ error: 'Erreur génération PDF' }, { status: 500 })
  }
}
