import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = createServerClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const body = await request.json()
  const { rows } = body

  if (!rows?.length) {
    return NextResponse.json({ error: 'Aucune transaction reçue' }, { status: 400 })
  }

  // ── Grouper les transactions par mois ───────────────────────────────────────
  // Chaque transaction porte son propre year/month calculé depuis sa date réelle
  const byMonth: Record<string, typeof rows> = {}
  for (const row of rows) {
    const key = `${row.year}-${row.month}`
    if (!byMonth[key]) byMonth[key] = []
    byMonth[key].push(row)
  }

  const MONTHS_FR = ['janvier','février','mars','avril','mai','juin',
                     'juillet','août','septembre','octobre','novembre','décembre']

  let totalImported = 0
  let totalSkipped  = 0
  const importedMonths: string[] = []

  // ── Traiter chaque mois indépendamment ─────────────────────────────────────
  for (const [key, monthRows] of Object.entries(byMonth)) {
    const [year, month] = key.split('-').map(Number)

    // Obtenir ou créer la période mensuelle
    let { data: period } = await supabase
      .from('monthly_periods')
      .select('id')
      .eq('user_id', user.id)
      .eq('year', year)
      .eq('month', month)
      .single()

    if (!period) {
      const { data: np, error: periodError } = await supabase
        .from('monthly_periods')
        .insert({ user_id: user.id, year, month, status: 'open' })
        .select()
        .single()

      if (periodError || !np) {
        console.error(`Impossible de créer la période ${year}-${month}:`, periodError)
        continue
      }
      period = np
    }

    // ── Charger les règles de catégorisation de l'utilisateur ──────────────────
    const { data: categoryRules } = await supabase
      .from('category_rules')
      .select('pattern, category_id, priority')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .order('priority', { ascending: false })

    function applyCategoryRules(name: string): string | null {
      if (!categoryRules?.length) return null
      const lower = name.toLowerCase()
      const matched = categoryRules.find(r => lower.includes(r.pattern.toLowerCase()))
      return matched?.category_id ?? null
    }

    // Récupérer les transactions existantes pour déduplication
    const [{ data: existingExpenses }, { data: existingIncomes }] = await Promise.all([
      supabase.from('monthly_expenses').select('amount, date, name').eq('period_id', period.id),
      supabase.from('monthly_incomes').select('amount, received_at, name').eq('period_id', period.id),
    ])

    const expenseKeys = new Set(
      (existingExpenses ?? []).map(e =>
        `${e.amount}_${e.date?.substring(0,10)}_${e.name?.substring(0,15)}`
      )
    )
    const incomeKeys = new Set(
      (existingIncomes ?? []).map(i =>
        `${i.amount}_${i.received_at?.substring(0,10)}_${i.name?.substring(0,15)}`
      )
    )

    const toInsertExpenses: any[] = []
    const toInsertIncomes:  any[] = []

    for (const row of monthRows as any[]) {
      const dateShort  = row.date?.substring(0, 10)
      const nameShort  = row.name?.substring(0, 15)
      const key        = `${row.amount}_${dateShort}_${nameShort}`

      if (row.isExpense) {
        if (expenseKeys.has(key)) { totalSkipped++; continue }
        toInsertExpenses.push({
          period_id:   period.id,
          user_id:     user.id,
          name:        row.name,
          amount:      parseFloat(row.amount),
          date:        row.date,
          category_id: applyCategoryRules(row.name) ?? row.category ?? 'Autre',
          source:      'import',
          is_recurring: false,
        })
        totalImported++
      } else {
        // Transaction positive = revenu
        if (incomeKeys.has(key)) { totalSkipped++; continue }
        toInsertIncomes.push({
          period_id:   period.id,
          user_id:     user.id,
          name:        row.name,
          amount:      parseFloat(row.amount),
          type:        detectIncomeType(row.name),
          is_recurring: false,
          received_at: row.date,
        })
        totalImported++
      }
    }

    // Insérer en batch
    if (toInsertExpenses.length > 0) {
      const { error } = await supabase.from('monthly_expenses').insert(toInsertExpenses)
      if (error) console.error(`Erreur insert expenses ${year}-${month}:`, error)
    }
    if (toInsertIncomes.length > 0) {
      const { error } = await supabase.from('monthly_incomes').insert(toInsertIncomes)
      if (error) console.error(`Erreur insert incomes ${year}-${month}:`, error)
    }

    if (toInsertExpenses.length + toInsertIncomes.length > 0) {
      importedMonths.push(`${MONTHS_FR[month-1]} ${year}`)
    }
  }

  // ── Notification de résultat ────────────────────────────────────────────────
  if (totalImported > 0) {
    await supabase.from('notifications').insert({
      user_id: user.id,
      type:    'import_complete',
      title:   'Import CSV terminé',
      message: `${totalImported} transaction${totalImported>1?'s':''} importée${totalImported>1?'s':''} dans ${importedMonths.length} mois. ${totalSkipped} doublon${totalSkipped>1?'s':''} ignoré${totalSkipped>1?'s':''}.`,
      data:    { imported: totalImported, skipped: totalSkipped, months: importedMonths },
    })
  }

  return NextResponse.json({
    imported: totalImported,
    skipped:  totalSkipped,
    months:   importedMonths,
  })
}

// Détecte le type de revenu depuis le libellé
function detectIncomeType(name: string): string {
  const l = name.toLowerCase()
  if (l.includes('salaire') || l.includes('vm distribution'))  return 'salary'
  if (l.includes('vir recu') || l.includes('virement'))        return 'secondary'
  if (l.includes('remise cheque'))                              return 'exceptional'
  if (l.includes('loyer') || l.includes('sci'))                return 'rental'
  if (l.includes('dividende') || l.includes('interet'))        return 'investment'
  return 'other'
}
