// app/api/import/route.ts

import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { parseCSVTransactions } from '@/lib/services/import.service'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  try {
    const body = await request.json()
    const { rows, headers, year, month, preview } = body

    if (!rows || !headers || !year || !month) {
      return NextResponse.json({ error: 'Données manquantes' }, { status: 400 })
    }

    // Récupérer les règles de catégorisation de l'utilisateur
    const { data: userRules } = await supabase
      .from('categorization_rules')
      .select('keyword, category, priority')
      .eq('user_id', user.id)
      .order('priority', { ascending: false })

    // Parser les transactions
    const result = parseCSVTransactions(rows, headers, userRules ?? [])

    // Mode preview : retourner sans insérer
    if (preview) {
      return NextResponse.json({
        preview: result.transactions.slice(0, 10),
        total: result.transactions.length,
        skipped: result.skipped,
        detectedFormat: result.detectedFormat,
        errors: result.errors,
      })
    }

    // Mode import : insérer dans la base
    // 1. Obtenir ou créer la période
    let { data: period } = await supabase
      .from('monthly_periods')
      .select('id')
      .eq('user_id', user.id)
      .eq('year', year)
      .eq('month', month)
      .single()

    if (!period) {
      const { data: newPeriod } = await supabase
        .from('monthly_periods')
        .insert({ user_id: user.id, year, month, status: 'open' })
        .select()
        .single()
      period = newPeriod
    }

    if (!period) {
      return NextResponse.json({ error: 'Impossible de créer la période' }, { status: 500 })
    }

    // 2. Récupérer les transactions existantes pour dédupliquer
    const { data: existing } = await supabase
      .from('monthly_expenses')
      .select('name, amount, date')
      .eq('period_id', period.id)

    const existingSet = new Set(
      (existing ?? []).map(e => `${e.name}|${e.amount}|${e.date?.split('T')[0]}`)
    )

    // 3. Filtrer les doublons
    const toInsert = result.transactions.filter(t => {
      const key = `${t.name}|${t.amount}|${t.date.split('T')[0]}`
      return !existingSet.has(key)
    })

    // 4. Insérer en batch
    let imported = 0
    if (toInsert.length > 0) {
      const { error: insertError } = await supabase
        .from('monthly_expenses')
        .insert(toInsert.map(t => ({
          period_id: period!.id,
          user_id: user.id,
          name: t.name,
          amount: t.amount,
          date: t.date,
          category_id: t.category,
          source: 'import',
          is_recurring: false,
        })))

      if (insertError) {
        return NextResponse.json({ error: insertError.message }, { status: 500 })
      }
      imported = toInsert.length
    }

    const duplicates = result.transactions.length - toInsert.length

    // 5. Logger l'import
    await supabase.from('import_logs').insert({
      user_id: user.id,
      period_id: period.id,
      filename: body.filename ?? 'import.csv',
      total_rows: rows.length,
      imported_rows: imported,
      skipped_rows: result.skipped + duplicates,
      status: 'completed',
    })

    return NextResponse.json({
      success: true,
      imported,
      duplicates,
      skipped: result.skipped,
      detectedFormat: result.detectedFormat,
    })

  } catch (error) {
    console.error('[Import] Error:', error)
    return NextResponse.json({ error: 'Erreur lors de l\'import' }, { status: 500 })
  }
}
