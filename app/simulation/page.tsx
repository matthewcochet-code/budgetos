'use client'
import { useState } from 'react'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatCurrency } from '@/lib/utils/currency'
import { useQuery } from '@tanstack/react-query'
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, ReferenceLine, Legend,
} from 'recharts'
import { Calculator, PiggyBank, TrendingUp, Home, RefreshCw } from 'lucide-react'

// ── Calcul mensualité emprunt ─────────────────────────────────────────────────
function calcLoan(capital: number, rate: number, months: number) {
  if (!capital || !months) return null
  const r = rate / 100 / 12
  if (r === 0) return { monthly: capital / months, totalCost: capital, totalInterest: 0 }
  const monthly     = capital * (r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
  const totalCost   = monthly * months
  const totalInterest = totalCost - capital
  return { monthly, totalCost, totalInterest }
}

// ── Amortissement mois par mois ───────────────────────────────────────────────
function buildAmortization(capital: number, rate: number, months: number) {
  const r       = rate / 100 / 12
  const monthly = r === 0 ? capital / months : capital * (r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
  let balance   = capital
  const data    = []
  for (let i = 1; i <= months; i++) {
    const interest  = balance * r
    const principal = monthly - interest
    balance         = Math.max(0, balance - principal)
    if (i % 12 === 0 || i === months) {
      data.push({ year: Math.ceil(i / 12), capital: Math.round(balance), interet: Math.round(interest * 12) })
    }
  }
  return data
}

// ── Projection épargne ────────────────────────────────────────────────────────
function buildSavingsProjection(initial: number, monthly: number, rate: number, years: number) {
  const r    = rate / 100 / 12
  const data = []
  let balance = initial
  for (let y = 0; y <= years; y++) {
    data.push({
      year: y,
      epargne: Math.round(balance),
      versements: Math.round(initial + monthly * 12 * y),
    })
    for (let m = 0; m < 12; m++) {
      balance = balance * (1 + r) + monthly
    }
  }
  return data
}

type Tab = 'loan' | 'savings' | 'retirement'

export default function SimulationPage() {
  const [activeTab, setActiveTab] = useState<Tab>('loan')

  // ── État simulateur emprunt ───────────────────────────────────────────────
  const [loanCapital, setLoanCapital] = useState('200000')
  const [loanRate, setLoanRate]       = useState('3.5')
  const [loanYears, setLoanYears]     = useState('20')

  // ── État projection épargne ───────────────────────────────────────────────
  const [savInit, setSavInit]           = useState('1000')
  const [savMonthly, setSavMonthly]     = useState('300')
  const [savRate, setSavRate]           = useState('3')
  const [savYears, setSavYears]         = useState('10')

  // ── État simulation retraite ──────────────────────────────────────────────
  const [retAge, setRetAge]         = useState('35')
  const [retRetireAt, setRetRetireAt] = useState('65')
  const [retMonthly, setRetMonthly] = useState('500')
  const [retRate, setRetRate]       = useState('4')
  const [retCurrent, setRetCurrent] = useState('5000')

  // Données budget réelles pour la capacité d'emprunt
  const { data: dashboard } = useQuery({
    queryKey: ['dashboard-sim'],
    queryFn: async () => {
      const now = new Date()
      const res = await fetch('/api/analytics/dashboard?year=' + now.getFullYear() + '&month=' + (now.getMonth() + 1))
      return res.json()
    },
  })

  const monthlyBalance = dashboard?.balance ?? 0

  // ── Calculs emprunt ───────────────────────────────────────────────────────
  const loanResult = calcLoan(
    parseFloat(loanCapital) || 0,
    parseFloat(loanRate) || 0,
    (parseInt(loanYears) || 0) * 12
  )
  const amortData  = loanResult
    ? buildAmortization(parseFloat(loanCapital)||0, parseFloat(loanRate)||0, (parseInt(loanYears)||0)*12)
    : []
  const canAfford  = loanResult ? loanResult.monthly <= monthlyBalance * 0.33 : null

  // ── Calculs épargne ───────────────────────────────────────────────────────
  const savData = buildSavingsProjection(
    parseFloat(savInit) || 0,
    parseFloat(savMonthly) || 0,
    parseFloat(savRate) || 0,
    parseInt(savYears) || 10
  )
  const finalSav   = savData[savData.length - 1]?.epargne ?? 0
  const totalPaid  = (parseFloat(savInit)||0) + (parseFloat(savMonthly)||0) * 12 * (parseInt(savYears)||10)
  const interests  = finalSav - totalPaid

  // ── Calculs retraite ──────────────────────────────────────────────────────
  const yearsToRetire = Math.max(0, (parseInt(retRetireAt)||65) - (parseInt(retAge)||35))
  const retData = buildSavingsProjection(
    parseFloat(retCurrent) || 0,
    parseFloat(retMonthly) || 0,
    parseFloat(retRate) || 0,
    yearsToRetire
  )
  const retFinal = retData[retData.length - 1]?.epargne ?? 0

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'loan',       label: 'Simulateur emprunt',   icon: Home },
    { id: 'savings',    label: 'Projection épargne',   icon: PiggyBank },
    { id: 'retirement', label: 'Simulation retraite',  icon: TrendingUp },
  ]

  return (
    <div className="flex flex-col h-full">
      <Header title="Simulation financière" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Tabs */}
        <div className="flex gap-2">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all ' +
                (activeTab === id
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-secondary text-muted-foreground hover:bg-secondary/80')}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* ── EMPRUNT ─────────────────────────────────────────────────────── */}
        {activeTab === 'loan' && (
          <div className="grid grid-cols-3 gap-6">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <Calculator className="w-4 h-4" /> Paramètres
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Montant emprunté (€)</Label>
                  <Input type="number" value={loanCapital} onChange={e => setLoanCapital(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Taux annuel (%)</Label>
                  <Input type="number" step="0.1" value={loanRate} onChange={e => setLoanRate(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Durée (années)</Label>
                  <Input type="number" value={loanYears} onChange={e => setLoanYears(e.target.value)} />
                </div>

                {monthlyBalance > 0 && (
                  <div className="bg-secondary rounded-xl p-3 text-sm">
                    <p className="text-muted-foreground text-xs mb-1">Votre solde mensuel actuel</p>
                    <p className="font-bold text-lg">{formatCurrency(monthlyBalance)}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Capacité d'emprunt recommandée (33%) :{' '}
                      <strong>{formatCurrency(monthlyBalance * 0.33)}/mois</strong>
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="col-span-2">
              <CardHeader className="pb-4">
                <CardTitle className="text-base">Résultats</CardTitle>
              </CardHeader>
              <CardContent>
                {loanResult ? (
                  <>
                    <div className="grid grid-cols-3 gap-4 mb-6">
                      <div className={'p-4 rounded-xl text-center ' + (canAfford ? 'bg-income/10' : 'bg-expense/10')}>
                        <p className="text-xs text-muted-foreground mb-1">Mensualité</p>
                        <p className={'text-xl font-bold ' + (canAfford === false ? 'text-expense' : canAfford ? 'text-income' : '')}>
                          {formatCurrency(loanResult.monthly)}
                        </p>
                        {canAfford !== null && (
                          <p className={'text-xs mt-1 font-medium ' + (canAfford ? 'text-income' : 'text-expense')}>
                            {canAfford ? '✓ Dans vos moyens' : '⚠ Dépasse 33% du budget'}
                          </p>
                        )}
                      </div>
                      <div className="p-4 rounded-xl text-center bg-secondary">
                        <p className="text-xs text-muted-foreground mb-1">Coût total</p>
                        <p className="text-xl font-bold">{formatCurrency(loanResult.totalCost)}</p>
                      </div>
                      <div className="p-4 rounded-xl text-center bg-expense/10">
                        <p className="text-xs text-muted-foreground mb-1">Intérêts payés</p>
                        <p className="text-xl font-bold text-expense">{formatCurrency(loanResult.totalInterest)}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {Math.round((loanResult.totalInterest / (parseFloat(loanCapital)||1)) * 100)}% du capital
                        </p>
                      </div>
                    </div>

                    {amortData.length > 0 && (
                      <ResponsiveContainer width="100%" height={200}>
                        <LineChart data={amortData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                          <XAxis dataKey="year" tickFormatter={v => 'An ' + v} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis tickFormatter={v => Math.round(v/1000) + 'k€'} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={55} />
                          <Tooltip formatter={(v: number) => formatCurrency(v)} />
                          <Legend formatter={v => v === 'capital' ? 'Capital restant' : 'Intérêts / an'} />
                          <Line type="monotone" dataKey="capital" stroke="#3b82f6" strokeWidth={2} dot={false} name="capital" />
                          <Line type="monotone" dataKey="interet" stroke="#ef4444" strokeWidth={2} dot={false} name="interet" />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">
                    Renseignez les paramètres pour voir les résultats
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* ── ÉPARGNE ─────────────────────────────────────────────────────── */}
        {activeTab === 'savings' && (
          <div className="grid grid-cols-3 gap-6">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <PiggyBank className="w-4 h-4" /> Paramètres
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Capital initial (€)</Label>
                  <Input type="number" value={savInit} onChange={e => setSavInit(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Versement mensuel (€)</Label>
                  <Input type="number" value={savMonthly} onChange={e => setSavMonthly(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Rendement annuel (%)</Label>
                  <Input type="number" step="0.1" value={savRate} onChange={e => setSavRate(e.target.value)} />
                  <p className="text-xs text-muted-foreground">Livret A : 3% · ETF : 6-8% · PEA : 5-7%</p>
                </div>
                <div className="space-y-2">
                  <Label>Horizon (années)</Label>
                  <Input type="number" value={savYears} onChange={e => setSavYears(e.target.value)} />
                </div>
              </CardContent>
            </Card>

            <Card className="col-span-2">
              <CardHeader className="pb-4">
                <CardTitle className="text-base">Projection sur {savYears} ans</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="p-4 rounded-xl text-center bg-income/10">
                    <p className="text-xs text-muted-foreground mb-1">Capital final</p>
                    <p className="text-xl font-bold text-income">{formatCurrency(finalSav)}</p>
                  </div>
                  <div className="p-4 rounded-xl text-center bg-secondary">
                    <p className="text-xs text-muted-foreground mb-1">Total versé</p>
                    <p className="text-xl font-bold">{formatCurrency(totalPaid)}</p>
                  </div>
                  <div className="p-4 rounded-xl text-center bg-primary/10">
                    <p className="text-xs text-muted-foreground mb-1">Intérêts générés</p>
                    <p className="text-xl font-bold text-primary">{formatCurrency(Math.max(0, interests))}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      × {totalPaid > 0 ? (finalSav / totalPaid).toFixed(2) : '—'} multiplicateur
                    </p>
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={savData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="year" tickFormatter={v => 'An ' + v} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={v => Math.round(v/1000) + 'k€'} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={55} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Legend formatter={v => v === 'epargne' ? 'Capital + intérêts' : 'Versements seuls'} />
                    <Line type="monotone" dataKey="epargne"    stroke="#10b981" strokeWidth={2.5} dot={false} name="epargne" />
                    <Line type="monotone" dataKey="versements" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 4" dot={false} name="versements" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}

        {/* ── RETRAITE ────────────────────────────────────────────────────── */}
        {activeTab === 'retirement' && (
          <div className="grid grid-cols-3 gap-6">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" /> Paramètres
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Âge actuel</Label>
                    <Input type="number" value={retAge} onChange={e => setRetAge(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>Âge de retraite</Label>
                    <Input type="number" value={retRetireAt} onChange={e => setRetRetireAt(e.target.value)} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Épargne actuelle (€)</Label>
                  <Input type="number" value={retCurrent} onChange={e => setRetCurrent(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Versement mensuel (€)</Label>
                  <Input type="number" value={retMonthly} onChange={e => setRetMonthly(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Rendement annuel estimé (%)</Label>
                  <Input type="number" step="0.1" value={retRate} onChange={e => setRetRate(e.target.value)} />
                </div>
              </CardContent>
            </Card>

            <Card className="col-span-2">
              <CardHeader className="pb-4">
                <CardTitle className="text-base">
                  À la retraite dans {yearsToRetire} ans
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 mb-6">
                  <div className="p-4 rounded-xl text-center bg-income/10">
                    <p className="text-xs text-muted-foreground mb-1">Capital retraite</p>
                    <p className="text-xl font-bold text-income">{formatCurrency(retFinal)}</p>
                  </div>
                  <div className="p-4 rounded-xl text-center bg-primary/10">
                    <p className="text-xs text-muted-foreground mb-1">Rente mensuelle (20 ans)</p>
                    <p className="text-xl font-bold text-primary">{formatCurrency(retFinal / (20 * 12))}</p>
                  </div>
                  <div className="p-4 rounded-xl text-center bg-secondary">
                    <p className="text-xs text-muted-foreground mb-1">Effort mensuel</p>
                    <p className="text-xl font-bold">{formatCurrency(parseFloat(retMonthly)||0)}</p>
                    {monthlyBalance > 0 && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {Math.round(((parseFloat(retMonthly)||0) / monthlyBalance) * 100)}% de votre solde
                      </p>
                    )}
                  </div>
                </div>
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={retData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="year" tickFormatter={v => (parseInt(retAge)||35) + Number(v) + ' ans'} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={v => Math.round(v/1000) + 'k€'} tick={{ fontSize: 11 }} axisLine={false} tickLine={false} width={55} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Line type="monotone" dataKey="epargne"    stroke="#10b981" strokeWidth={2.5} dot={false} name="Capital projeté" />
                    <Line type="monotone" dataKey="versements" stroke="#94a3b8" strokeWidth={1.5} strokeDasharray="4 4" dot={false} name="Versements seuls" />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
