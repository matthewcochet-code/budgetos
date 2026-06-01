'use client'
import { useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useAppStore } from '@/store/app.store'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useToast } from '@/components/ui/toaster'
import { formatCurrency } from '@/lib/utils/currency'
import { MONTHS_FR } from '@/lib/utils/date'
import { Upload, FileText, CheckCircle2, X, Info, TrendingUp, CreditCard } from 'lucide-react'

// ─── Configs banques ─────────────────────────────────────────────────────────
const BANK_CONFIGS: Record<string, {
  label: string; delimiter: string; encoding: string
  dateCol: string; labelCol: string; amountCol: string; decimalSep: string
}> = {
  'societe-generale': {
    label: '🏦 Société Générale',
    delimiter: ';', encoding: 'ISO-8859-1',
    dateCol: "Date de l'opération",
    labelCol: "Détail de l'écriture",
    amountCol: "Montant de l'opération",
    decimalSep: ',',
  },
  'bnp': {
    label: '🏦 BNP Paribas',
    delimiter: ';', encoding: 'UTF-8',
    dateCol: 'Date', labelCol: 'Libellé simplifié', amountCol: 'Montant', decimalSep: ',',
  },
  'credit-agricole': {
    label: '🏦 Crédit Agricole',
    delimiter: ';', encoding: 'UTF-8',
    dateCol: 'Date opération', labelCol: 'Libellé', amountCol: 'Montant', decimalSep: ',',
  },
  'boursorama': {
    label: '🏦 Boursorama',
    delimiter: ';', encoding: 'UTF-8',
    dateCol: 'dateOp', labelCol: 'label', amountCol: 'amount', decimalSep: ',',
  },
  'revolut': {
    label: '💳 Revolut',
    delimiter: ',', encoding: 'UTF-8',
    dateCol: 'Started Date', labelCol: 'Description', amountCol: 'Amount', decimalSep: '.',
  },
  'n26': {
    label: '💳 N26',
    delimiter: ',', encoding: 'UTF-8',
    dateCol: 'Date', labelCol: 'Payee', amountCol: 'Amount (EUR)', decimalSep: '.',
  },
}

// ─── Catégorisation ───────────────────────────────────────────────────────────
const CAT_KEYS: Record<string, string[]> = {
  'Alimentation':     ['carrefour','leclerc','lidl','aldi','auchan','monoprix','franprix','casino','solodis','supermarche','biocoop'],
  'Transport':        ['sncf','ratp','uber','bolt','total','bp','esso','shell','parking','autoroute'],
  'Restaurants':      ['restaurant','mcdonalds','burger','kfc','quick','dominos','pizza','sushi','kebab','brasserie'],
  'Logement':         ['loyer','edf','engie','suez','gaz','electricite','orange','sfr','free','bouygues','sogefinanc','franfinance','pret'],
  'Abonnements':      ['netflix','spotify','disney','amazon','apple','google','microsoft','deezer','riot','sobrio'],
  'Santé':            ['pharmacie','medecin','hopital','clinique','mutuelle','opticien'],
  'Loisirs':          ['cinema','theatre','sport','fitness','fnac','cultura','i-run','aliexpress'],
  'Frais bancaires':  ['commission','frais','cotisation','interets','incidents'],
  'Virements':        ['vir recu','virement','salaire','remise cheque'],
}

function detectCat(label: string): string {
  const l = label.toLowerCase()
  for (const [cat, kws] of Object.entries(CAT_KEYS)) {
    if (kws.some(k => l.includes(k))) return cat
  }
  return 'Autre'
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
function parseDate(s: string): Date | null {
  const t = s?.trim()
  if (!t) return null
  const m1 = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
  if (m1) return new Date(`${m1[3]}-${m1[2].padStart(2,'0')}-${m1[1].padStart(2,'0')}`)
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) return new Date(t.substring(0,10))
  return null
}

function parseAmt(s: string, dec: string): number {
  let c = s?.trim().replace(/\s*[A-Z]{3}\s*$/, '')
  if (!c) return NaN
  c = dec === ',' ? c.replace(/\s/g,'').replace(/\./g,'').replace(',','.') : c.replace(/,/g,'')
  return parseFloat(c)
}

function readFile(file: File, enc: string): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = e => res(e.target?.result as string)
    r.onerror = rej
    r.readAsText(file, enc)
  })
}

function parseCSV(text: string, delim: string): string[][] {
  return text.split(/\r?\n/).map(line => {
    const cols: string[] = []
    let cur = '', inQ = false
    for (const ch of line) {
      if (ch === '"') inQ = !inQ
      else if (ch === delim && !inQ) { cols.push(cur.trim()); cur = '' }
      else cur += ch
    }
    cols.push(cur.trim())
    return cols
  }).filter(r => r.some(c => c.trim()))
}

// Nettoie les labels SG trop verbeux
function cleanLabel(raw: string): string {
  return raw
    .replace(/PRELEVEMENT EUROPEEN \d+ DE: /i, '')
    .replace(/VIR INST[A-Z]* [A-Z]* \d+ DE: /i, '')
    .replace(/VIR INSTANTANE EMIS LOGITEL POUR: /i, '')
    .replace(/VIR RECU\s+\S+\s+DE: /i, '')
    .replace(/VIR EUROPEEN EMIS\s+LOGITEL POUR: /i, '')
    .replace(/POUR: /i, '')
    .replace(/MOTIF: .*/i, '')
    .replace(/COMMERCE ELECTRONIQUE.*/i, '')
    .replace(/\d{15,}/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

interface ParsedRow {
  date: Date
  year: number
  month: number
  label: string
  rawLabel: string
  amount: number
  category: string
  selected: boolean
  isExpense: boolean
}

// ─── Composant ────────────────────────────────────────────────────────────────
export default function ImportPage() {
  const { currentYear, currentMonth } = useAppStore()
  const [bankFormat, setBankFormat]   = useState('societe-generale')
  const [rows, setRows]               = useState<ParsedRow[]>([])
  const [isDragging, setIsDragging]   = useState(false)
  const [fileName, setFileName]       = useState('')
  const [step, setStep]               = useState<'upload'|'preview'|'done'>('upload')
  const [importing, setImporting]     = useState(false)
  const [result, setResult]           = useState<{imported:number;skipped:number;months:string[]}|null>(null)
  const [parseError, setParseError]   = useState('')
  const [filterMonth, setFilterMonth] = useState<string>('all')
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const processFile = useCallback(async (file: File) => {
    setFileName(file.name)
    setParseError('')
    const cfg = BANK_CONFIGS[bankFormat] ?? BANK_CONFIGS['societe-generale']

    try {
      const text = await readFile(file, cfg.encoding)
      const allRows = parseCSV(text, cfg.delimiter)

      // Trouver la ligne d'en-têtes (ignore les lignes metadata qui commencent par = ou sont vides)
      let headerIdx = -1
      for (let i = 0; i < Math.min(allRows.length, 8); i++) {
        const first = allRows[i][0]?.replace(/^["=]+/, '').trim() ?? ''
        if (!first) continue
        // Si la première cellule n'est pas une date et ne commence pas par =, c'est les en-têtes
        const isDate     = /^\d{1,2}\/\d{1,2}\/\d{4}$/.test(first)
        const isMeta     = first.startsWith('=') || allRows[i][0]?.startsWith('="')
        const isNumeric  = /^\d+$/.test(first)
        if (!isDate && !isMeta && !isNumeric) {
          headerIdx = i
          break
        }
      }

      if (headerIdx === -1) {
        setParseError('En-têtes non détectés. Vérifiez le format sélectionné.')
        return
      }

      // Normalise les en-têtes (retire guillemets, espaces)
      const headers = allRows[headerIdx].map(h =>
        h.replace(/^["']+/, '').replace(/["']+$/, '').trim()
      )

      // Trouve l'index d'une colonne par correspondance partielle insensible aux accents
      const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      const findIdx = (target: string) => {
        const t = norm(target)
        let best = -1, bestScore = 0
        headers.forEach((h, i) => {
          const hn = norm(h)
          if (hn === t)               { best = i; bestScore = 3 }
          else if (bestScore < 2 && hn.includes(t)) { best = i; bestScore = 2 }
          else if (bestScore < 1 && t.includes(hn) && hn.length > 3) { best = i; bestScore = 1 }
        })
        return best
      }

      const dateIdx   = findIdx(cfg.dateCol)
      const labelIdx  = findIdx(cfg.labelCol)
      const amountIdx = findIdx(cfg.amountCol)

      if (dateIdx === -1 || labelIdx === -1 || amountIdx === -1) {
        setParseError(
          `Colonnes non trouvées.\nEn-têtes détectés : "${headers.join(' | ')}"\n` +
          `Cherchait : date="${cfg.dateCol}" label="${cfg.labelCol}" montant="${cfg.amountCol}"`
        )
        return
      }

      // Parse les lignes de données
      const parsed: ParsedRow[] = []
      for (let i = headerIdx + 1; i < allRows.length; i++) {
        const row = allRows[i]
        if (!row || row.length < Math.max(dateIdx, labelIdx, amountIdx) + 1) continue

        const dateStr   = row[dateIdx]?.trim()
        const rawLabel  = row[labelIdx]?.trim()
        const amountStr = row[amountIdx]?.trim()

        if (!dateStr || !rawLabel || !amountStr) continue

        const date   = parseDate(dateStr)
        const amount = parseAmt(amountStr, cfg.decimalSep)

        if (!date || isNaN(amount) || amount === 0) continue

        const isExpense = amount < 0
        const label     = cleanLabel(rawLabel)
        const year      = date.getFullYear()
        const month     = date.getMonth() + 1

        parsed.push({
          date, year, month,
          label: label || rawLabel,
          rawLabel,
          amount: Math.abs(amount),
          category: detectCat(rawLabel),
          selected: isExpense, // sélectionne dépenses par défaut
          isExpense,
        })
      }

      if (parsed.length === 0) {
        setParseError('Aucune transaction trouvée. Vérifiez que le bon format de banque est sélectionné.')
        return
      }

      setRows(parsed.sort((a, b) => b.date.getTime() - a.date.getTime()))
      setFilterMonth('all')
      setStep('preview')
    } catch (err) {
      console.error(err)
      setParseError('Erreur de lecture du fichier.')
    }
  }, [bankFormat])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false)
    const f = e.dataTransfer.files[0]; if (f) processFile(f)
  }, [processFile])

  const handleImport = async () => {
    const selected = rows.filter(r => r.selected)
    if (!selected.length) { toast({ title: 'Sélectionnez au moins une transaction', variant: 'destructive' }); return }
    setImporting(true)
    const res = await fetch('/api/import/csv', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rows: selected.map(r => ({
          name: r.label, amount: r.amount,
          date: r.date.toISOString(),
          category: r.category,
          isExpense: r.isExpense,
          year: r.year, month: r.month, // ← on envoie le bon mois !
        })),
      }),
    })
    setImporting(false)
    if (res.ok) {
      const data = await res.json()
      setResult(data)
      setStep('done')
      queryClient.invalidateQueries({ queryKey: ['expenses'] })
      queryClient.invalidateQueries({ queryKey: ['incomes'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    } else {
      toast({ title: 'Erreur lors de l\'import', variant: 'destructive' })
    }
  }

  const reset = () => { setStep('upload'); setRows([]); setFileName(''); setResult(null); setParseError('') }

  // Mois disponibles dans les transactions
  const availableMonths = Array.from(new Set(rows.map(r => `${r.year}-${r.month}`)))
    .sort((a, b) => b.localeCompare(a))

  // Transactions filtrées par mois sélectionné
  const displayedRows = filterMonth === 'all' ? rows : rows.filter(r => `${r.year}-${r.month}` === filterMonth)

  const selectedCount  = rows.filter(r => r.selected).length
  const expenseCount   = rows.filter(r => r.isExpense).length
  const incomeCount    = rows.filter(r => !r.isExpense).length
  const monthsCount    = availableMonths.length

  const monthLabel = (key: string) => {
    const [y, m] = key.split('-').map(Number)
    return `${MONTHS_FR[m-1]} ${y}`
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="Importer un relevé bancaire" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5 max-w-4xl">

        {/* UPLOAD */}
        {step === 'upload' && (
          <>
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex gap-3">
              <Info className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-semibold mb-1">✨ Import intelligent multi-mois</p>
                <p>Chaque transaction est automatiquement placée dans <strong>le bon mois</strong> selon sa date. Vous pouvez importer plusieurs mois en une seule fois.</p>
              </div>
            </div>

            <Card>
              <CardHeader><CardTitle className="text-base">1. Sélectionnez votre banque</CardTitle></CardHeader>
              <CardContent>
                <Select value={bankFormat} onValueChange={setBankFormat}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(BANK_CONFIGS).map(([k,v]) => (
                      <SelectItem key={k} value={k}>{v.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-base">2. Déposez votre fichier CSV</CardTitle></CardHeader>
              <CardContent>
                {parseError && (
                  <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 whitespace-pre-line">
                    <div className="flex items-start gap-2"><X className="w-4 h-4 shrink-0 mt-0.5" />{parseError}</div>
                  </div>
                )}
                <div
                  className={`border-2 border-dashed rounded-xl p-12 text-center cursor-pointer transition-colors ${isDragging ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50 hover:bg-primary/5'}`}
                  onDragOver={e=>{e.preventDefault();setIsDragging(true)}}
                  onDragLeave={()=>setIsDragging(false)}
                  onDrop={handleDrop}
                  onClick={()=>document.getElementById('csv-input')?.click()}
                >
                  <Upload className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="font-medium text-sm mb-1">Déposez votre fichier CSV ici</p>
                  <p className="text-xs text-muted-foreground mb-4">ou cliquez pour parcourir</p>
                  <Button variant="outline" size="sm" type="button">Parcourir…</Button>
                  <input id="csv-input" type="file" accept=".csv,.CSV" className="hidden"
                    onChange={e=>{const f=e.target.files?.[0];if(f)processFile(f)}} />
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* PREVIEW */}
        {step === 'preview' && (
          <>
            {/* Résumé global */}
            <div className="grid grid-cols-4 gap-3">
              <Card className="p-4 text-center">
                <p className="text-2xl font-bold">{rows.length}</p>
                <p className="text-xs text-muted-foreground mt-1">transactions</p>
              </Card>
              <Card className="p-4 text-center">
                <p className="text-2xl font-bold text-expense">{expenseCount}</p>
                <p className="text-xs text-muted-foreground mt-1">dépenses</p>
              </Card>
              <Card className="p-4 text-center">
                <p className="text-2xl font-bold text-income">{incomeCount}</p>
                <p className="text-xs text-muted-foreground mt-1">revenus</p>
              </Card>
              <Card className="p-4 text-center">
                <p className="text-2xl font-bold text-primary">{monthsCount}</p>
                <p className="text-xs text-muted-foreground mt-1">mois détectés</p>
              </Card>
            </div>

            {/* Info multi-mois */}
            {monthsCount > 1 && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600 shrink-0" />
                <span>
                  <strong>{monthsCount} mois détectés</strong> dans ce relevé. Chaque transaction sera importée dans le bon mois automatiquement :
                  <span className="ml-1 font-medium">{availableMonths.map(monthLabel).join(', ')}</span>
                </span>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-between flex-wrap gap-3">
              <div className="flex gap-2 flex-wrap">
                <Button variant="outline" size="sm"
                  onClick={()=>setRows(r=>r.map(x=>({...x,selected:x.isExpense})))}>
                  <CreditCard className="w-3.5 h-3.5 mr-1.5 text-expense"/> Dépenses seulement
                </Button>
                <Button variant="outline" size="sm"
                  onClick={()=>setRows(r=>r.map(x=>({...x,selected:true})))}>
                  Tout sélectionner
                </Button>
                <Button variant="outline" size="sm"
                  onClick={()=>setRows(r=>r.map(x=>({...x,selected:false})))}>
                  Tout désélectionner
                </Button>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={reset}>
                  <X className="w-4 h-4 mr-1.5"/> Recommencer
                </Button>
                <Button size="sm" onClick={handleImport} loading={importing}>
                  <Upload className="w-4 h-4 mr-1.5"/>
                  Importer {selectedCount} transaction{selectedCount>1?'s':''}
                </Button>
              </div>
            </div>

            {/* Filtre par mois */}
            {monthsCount > 1 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs text-muted-foreground">Afficher :</span>
                <button
                  onClick={()=>setFilterMonth('all')}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${filterMonth==='all' ? 'bg-primary text-white' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}
                >Tous les mois ({rows.length})</button>
                {availableMonths.map(key => (
                  <button key={key}
                    onClick={()=>setFilterMonth(key)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-colors capitalize ${filterMonth===key ? 'bg-primary text-white' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}
                  >
                    {monthLabel(key)} ({rows.filter(r=>`${r.year}-${r.month}`===key).length})
                  </button>
                ))}
              </div>
            )}

            {/* Liste des transactions */}
            <Card>
              <CardContent className="pt-4">
                <div className="divide-y divide-border max-h-[520px] overflow-y-auto">
                  {displayedRows.map((row, i) => {
                    const globalIdx = rows.indexOf(row)
                    return (
                      <div key={i}
                        className={`flex items-center gap-3 py-3 transition-opacity ${row.selected ? 'opacity-100' : 'opacity-40'}`}>
                        <input
                          type="checkbox" checked={row.selected}
                          onChange={e=>setRows(r=>r.map((x,j)=>j===globalIdx?{...x,selected:e.target.checked}:x))}
                          className="w-4 h-4 rounded shrink-0 cursor-pointer"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{row.label}</p>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            {/* Date avec le mois clairement visible */}
                            <span className="text-xs text-muted-foreground">
                              {row.date.toLocaleDateString('fr-FR',{day:'2-digit',month:'long',year:'numeric'})}
                            </span>
                            <Badge variant="secondary" className="text-[10px] py-0">{row.category}</Badge>
                            {!row.isExpense && (
                              <Badge variant="income" className="text-[10px] py-0 flex items-center gap-0.5">
                                <TrendingUp className="w-2.5 h-2.5"/>Revenu
                              </Badge>
                            )}
                          </div>
                        </div>
                        <span className={`text-sm font-semibold shrink-0 ${row.isExpense?'text-expense':'text-income'}`}>
                          {row.isExpense?'-':'+'}{formatCurrency(row.amount)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {/* RÉSULTAT */}
        {step === 'done' && result && (
          <Card>
            <CardContent className="pt-10 pb-10 text-center">
              <CheckCircle2 className="w-14 h-14 text-income mx-auto mb-4"/>
              <h2 className="text-xl font-semibold mb-2">Import terminé !</h2>

              <div className="flex justify-center gap-10 my-6">
                <div><p className="text-3xl font-bold text-income">{result.imported}</p><p className="text-xs text-muted-foreground mt-1">importée{result.imported>1?'s':''}</p></div>
                <div><p className="text-3xl font-bold text-muted-foreground">{result.skipped}</p><p className="text-xs text-muted-foreground mt-1">doublon{result.skipped>1?'s':''} ignoré{result.skipped>1?'s':''}</p></div>
              </div>

              {result.months?.length > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 mb-6 text-sm text-green-800 max-w-sm mx-auto">
                  <p className="font-semibold mb-1">Répartis dans {result.months.length} mois :</p>
                  <p className="capitalize">{result.months.join(', ')}</p>
                </div>
              )}

              <div className="flex justify-center gap-3">
                <Button variant="outline" onClick={reset}>Nouvel import</Button>
                <Button onClick={()=>window.location.href='/expenses'}>Voir les dépenses →</Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
