import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { renderToBuffer } from '@react-pdf/renderer'
import { AnnualReportPdf } from '@/components/pdf/AnnualReportPdf'
import React from 'react'

export async function GET(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const year = parseInt(searchParams.get('year') ?? new Date().getFullYear().toString())

  // Fetch annual data
  const res = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/reports/annual?year=${year}`, {
    headers: { cookie: request.headers.get('cookie') ?? '' },
  })
  if (!res.ok) return NextResponse.json({ error: 'Erreur données annuelles' }, { status: 500 })

  const { current, previous, comparison, prevYear } = await res.json()

  const { data: profile } = await supabase.from('profiles').select('name, email').eq('id', user.id).single()

  try {
    const pdfBuffer = await renderToBuffer(
      React.createElement(AnnualReportPdf, {
        current, previous, comparison,
        year, prevYear,
        userName: profile?.name ?? profile?.email ?? 'Utilisateur',
      })
    )

    return new NextResponse(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="budget-annuel-${year}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      },
    })
  } catch (err) {
    console.error('Annual PDF error:', err)
    return NextResponse.json({ error: 'Erreur génération PDF' }, { status: 500 })
  }
}
