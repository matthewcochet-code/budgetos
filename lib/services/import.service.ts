// lib/services/import.service.ts

export interface RawCSVRow {
  [key: string]: string
}

export interface ParsedTransaction {
  name: string
  amount: number
  date: string
  category: string
  source: 'import'
  raw: RawCSVRow
  isDuplicate?: boolean
}

export interface ImportResult {
  transactions: ParsedTransaction[]
  skipped: number
  errors: string[]
  detectedFormat: string
}

// ── Formats de banques françaises connues ────────────────────

const BANK_FORMATS: Record<string, {
  name: string
  dateCol: string[]
  labelCol: string[]
  amountCol: string[]
  creditCol?: string[]
  debitCol?: string[]
  dateFormat: string
  delimiter: string
}> = {
  bnp: {
    name: 'BNP Paribas',
    dateCol: ['Date', 'date', 'DATE'],
    labelCol: ['Libellé', 'libelle', 'LIBELLE', 'Description'],
    amountCol: ['Montant', 'montant', 'MONTANT'],
    dateFormat: 'dd/MM/yyyy',
    delimiter: ';',
  },
  credit_agricole: {
    name: 'Crédit Agricole',
    dateCol: ['Date opération', 'Date'],
    labelCol: ['Libellé opération', 'Libellé'],
    debitCol: ['Débit', 'Montant débit'],
    creditCol: ['Crédit', 'Montant crédit'],
    dateFormat: 'dd/MM/yyyy',
    delimiter: ';',
  },
  societe_generale: {
    name: 'Société Générale',
    dateCol: ['Date', 'date'],
    labelCol: ['Libelle', 'libelle', 'LIBELLE'],
    debitCol: ['Debit', 'debit'],
    creditCol: ['Credit', 'credit'],
    dateFormat: 'dd/MM/yyyy',
    delimiter: ';',
  },
  revolut: {
    name: 'Revolut',
    dateCol: ['Started Date', 'Completed Date'],
    labelCol: ['Description'],
    amountCol: ['Amount'],
    dateFormat: "yyyy-MM-dd HH:mm:ss",
    delimiter: ',',
  },
  generic: {
    name: 'Format générique',
    dateCol: ['date', 'Date', 'DATE', 'Transaction Date'],
    labelCol: ['label', 'Label', 'description', 'Description', 'libelle', 'Libellé'],
    amountCol: ['amount', 'Amount', 'montant', 'Montant', 'value', 'Value'],
    dateFormat: 'dd/MM/yyyy',
    delimiter: ',',
  },
}

// ── Règles de catégorisation par défaut ──────────────────────

const DEFAULT_RULES: { keyword: string; category: string; priority: number }[] = [
  { keyword: 'netflix', category: 'Abonnements', priority: 100 },
  { keyword: 'spotify', category: 'Abonnements', priority: 100 },
  { keyword: 'amazon prime', category: 'Abonnements', priority: 100 },
  { keyword: 'disney', category: 'Abonnements', priority: 100 },
  { keyword: 'apple', category: 'Abonnements', priority: 90 },
  { keyword: 'sfr', category: 'Abonnements', priority: 100 },
  { keyword: 'bouygues', category: 'Abonnements', priority: 100 },
  { keyword: 'orange', category: 'Abonnements', priority: 100 },
  { keyword: 'free', category: 'Abonnements', priority: 90 },
  { keyword: 'carrefour', category: 'Alimentation', priority: 100 },
  { keyword: 'leclerc', category: 'Alimentation', priority: 100 },
  { keyword: 'lidl', category: 'Alimentation', priority: 100 },
  { keyword: 'aldi', category: 'Alimentation', priority: 100 },
  { keyword: 'monoprix', category: 'Alimentation', priority: 100 },
  { keyword: 'intermarche', category: 'Alimentation', priority: 100 },
  { keyword: 'uber eats', category: 'Restaurants', priority: 100 },
  { keyword: 'deliveroo', category: 'Restaurants', priority: 100 },
  { keyword: 'mcdonald', category: 'Restaurants', priority: 100 },
  { keyword: 'total', category: 'Transport', priority: 100 },
  { keyword: 'sncf', category: 'Transport', priority: 100 },
  { keyword: 'ratp', category: 'Transport', priority: 100 },
  { keyword: 'uber', category: 'Transport', priority: 90 },
  { keyword: 'edf', category: 'Logement', priority: 100 },
  { keyword: 'engie', category: 'Logement', priority: 100 },
  { keyword: 'loyer', category: 'Logement', priority: 100 },
  { keyword: 'pharmacie', category: 'Santé', priority: 100 },
  { keyword: 'medecin', category: 'Santé', priority: 100 },
  { keyword: 'fnac', category: 'Loisirs', priority: 100 },
  { keyword: 'decathlon', category: 'Loisirs', priority: 100 },
  { keyword: 'cinema', category: 'Loisirs', priority: 100 },
  { keyword: 'zara', category: 'Vêtements', priority: 100 },
  { keyword: 'amazon', category: 'Loisirs', priority: 50 },
]

// ── Fonctions utilitaires ────────────────────────────────────

function detectBankFormat(headers: string[]): string {
  const headerStr = headers.join('|').toLowerCase()
  if (headerStr.includes('started date') || headerStr.includes('completed date')) return 'revolut'
  if (headerStr.includes('libellé opération')) return 'credit_agricole'
  if (headerStr.includes('libelle')) return 'societe_generale'
  return 'generic'
}

export function autoCategorizeName(
  name: string,
  customRules: { keyword: string; category: string; priority: number }[] = []
): string {
  const normalized = name.toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Enlever les accents

  const allRules = [...customRules, ...DEFAULT_RULES]
    .sort((a, b) => b.priority - a.priority)

  for (const rule of allRules) {
    const keyword = rule.keyword.toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
    if (normalized.includes(keyword)) {
      return rule.category
    }
  }

  return 'Autre'
}

function parseAmount(value: string): number {
  if (!value) return 0
  // Gérer les formats européens (1.234,56) et américains (1,234.56)
  const cleaned = value
    .replace(/\s/g, '')
    .replace(',', '.') // Remplacer virgule décimale
    .replace(/[^\d.-]/g, '')
  return parseFloat(cleaned) || 0
}

function parseDate(value: string, format: string): string {
  if (!value) return new Date().toISOString()
  try {
    // Format dd/MM/yyyy → ISO
    if (format === 'dd/MM/yyyy') {
      const parts = value.split('/')
      if (parts.length === 3) {
        const d = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]))
        return d.toISOString()
      }
    }
    // Format ISO ou autre → essayer directement
    const d = new Date(value)
    if (!isNaN(d.getTime())) return d.toISOString()
  } catch {}
  return new Date().toISOString()
}

function getColumnValue(row: RawCSVRow, candidates: string[]): string {
  for (const col of candidates) {
    if (row[col] !== undefined && row[col] !== '') {
      return row[col].trim()
    }
  }
  return ''
}

// ── Fonction principale ──────────────────────────────────────

export function parseCSVTransactions(
  rows: RawCSVRow[],
  headers: string[],
  customRules: { keyword: string; category: string; priority: number }[] = []
): ImportResult {
  const formatKey = detectBankFormat(headers)
  const format = BANK_FORMATS[formatKey] ?? BANK_FORMATS.generic
  const transactions: ParsedTransaction[] = []
  const errors: string[] = []
  let skipped = 0

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]
    try {
      const rawDate = getColumnValue(row, format.dateCol)
      const rawLabel = getColumnValue(row, format.labelCol)

      if (!rawLabel) { skipped++; continue }

      let amount = 0

      if (format.debitCol && format.creditCol) {
        // Format avec colonnes débit/crédit séparées
        const debit = parseAmount(getColumnValue(row, format.debitCol))
        const credit = parseAmount(getColumnValue(row, format.creditCol))
        // On prend uniquement les débits (dépenses)
        if (debit > 0) amount = debit
        else if (credit > 0) { skipped++; continue } // Revenus → skip pour import dépenses
        else { skipped++; continue }
      } else {
        // Colonne montant unique
        amount = Math.abs(parseAmount(getColumnValue(row, format.amountCol)))
        if (amount <= 0) { skipped++; continue }
        
        // Si montant positif dans colonne unique = revenu → skip
        const rawAmount = getColumnValue(row, format.amountCol ?? [])
        if (!rawAmount.includes('-') && parseAmount(rawAmount) > 0) {
          skipped++; continue
        }
      }

      const date = parseDate(rawDate, format.dateFormat)
      const category = autoCategorizeName(rawLabel, customRules)

      transactions.push({
        name: rawLabel,
        amount,
        date,
        category,
        source: 'import',
        raw: row,
      })
    } catch (e) {
      errors.push(`Ligne ${i + 2}: ${e}`)
    }
  }

  return {
    transactions,
    skipped,
    errors,
    detectedFormat: format.name,
  }
}
