'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatCurrency } from '@/lib/utils/currency'
import { useToast } from '@/components/ui/toaster'
import { Plus, Trash2, Landmark, TrendingDown, Pencil, CheckCircle2 } from 'lucide-react'
import type { Debt, DebtCategory } from '@/types/database'

const DEBT_CATEGORIES: Record<DebtCategory, { label: string; icon: string; color: string }> = {
  mortgage: { label: 'Immobilier', icon: '🏠', color: '#3b82f6' },
  car:      { label: 'Auto',       icon: '🚗', color: '#f59e0b' },
  personal: { label: 'Personnel',  icon: '💳', color: '#8b5cf6' },
  student:  { label: 'Étudiant',   icon: '📚', color: '#10b981' },
  other:    { label: 'Autre',      icon: '📋', color: '#64748b' },
}

function calcInterestLeft(remaining: number, rate: number, payment: number): number {
  if (rate === 0 || payment <= 0) return 0
  const monthlyRate = rate / 100 / 12
  if (monthlyRate <= 0) return 0
  const months = remaining > 0 && payment > remaining * monthlyRate
    ? Math.ceil(Math.log(payment / (payment - remaining * monthlyRate)) / Math.log(1 + monthlyRate))
    : 0
  if (months <= 0 || months > 600) return 0
  return months * payment - remaining
}

const defaultForm = {
  name: '', initial_capital: '', remaining_capital: '',
  interest_rate: '0', monthly_payment: '',
  end_date: '', category: 'other' as DebtCategory, notes: '',
}

export default function DettesPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editDebt, setEditDebt] = useState<Debt | null>(null)
  const [form, setForm] = useState(defaultForm)
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: debts = [], isLoading } = useQuery<Debt[]>({
    queryKey: ['debts'],
    queryFn: async () => {
      const res = await fetch('/api/debts')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      const url = editDebt ? `/api/debts/${editDebt.id}` : '/api/debts'
      const method = editDebt ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          initial_capital: parseFloat(form.initial_capital),
          remaining_capital: parseFloat(form.remaining_capital || form.initial_capital),
          interest_rate: parseFloat(form.interest_rate || '0'),
          monthly_payment: parseFloat(form.monthly_payment),
          end_date: form.end_date || null,
        }),
      })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debts'] })
      toast({ title: editDebt ? 'Dette mise à jour' : 'Dette ajoutée', variant: 'success' })
      setDialogOpen(false)
      setEditDebt(null)
      setForm(defaultForm)
    },
    onError: () => toast({ title: 'Erreur', variant: 'error' }),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/debts/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['debts'] })
      toast({ title: 'Dette supprimée', variant: 'success' })
    },
  })

  const openAdd = () => { setEditDebt(null); setForm(defaultForm); setDialogOpen(true) }
  const openEdit = (debt: Debt) => {
    setEditDebt(debt)
    setForm({
      name: debt.name,
      initial_capital: String(debt.initial_capital),
      remaining_capital: String(debt.remaining_capital),
      interest_rate: String(debt.interest_rate),
      monthly_payment: String(debt.monthly_payment),
      end_date: debt.end_date ?? '',
      category: debt.category,
      notes: debt.notes ?? '',
    })
    setDialogOpen(true)
  }

  const active = debts.filter(d => d.is_active)
  const totalRemaining = active.reduce((s, d) => s + d.remaining_capital, 0)
  const totalInitial = active.reduce((s, d) => s + d.initial_capital, 0)
  const totalMonthly = active.reduce((s, d) => s + d.monthly_payment, 0)
  const totalInterestLeft = active.reduce((s, d) => s + calcInterestLeft(d.remaining_capital, d.interest_rate, d.monthly_payment), 0)
  const globalProgress = totalInitial > 0 ? Math.round(((totalInitial - totalRemaining) / totalInitial) * 100) : 0

  return (
    <div className="flex flex-col h-full">
      <Header title="Gestion des dettes" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Capital restant</p>
            <p className="text-2xl font-bold text-expense">{formatCurrency(totalRemaining)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Mensualités totales</p>
            <p className="text-2xl font-bold">{formatCurrency(totalMonthly)}</p>
            <p className="text-xs text-muted-foreground mt-1">/mois</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Intérêts restants</p>
            <p className="text-2xl font-bold text-orange-500">{formatCurrency(totalInterestLeft)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Progression globale</p>
            <p className="text-2xl font-bold text-income">{globalProgress}%</p>
            <div className="mt-1.5 h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div className="h-full bg-income rounded-full transition-all" style={{ width: `${globalProgress}%` }} />
            </div>
          </Card>
        </div>

        {/* Liste des dettes */}
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <Landmark className="w-4 h-4 text-primary" /> Mes dettes
            </CardTitle>
            <Button size="sm" onClick={openAdd}>
              <Plus className="w-4 h-4 mr-1.5" /> Ajouter
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">{[1,2].map(i => <Skeleton key={i} className="h-28 w-full" />)}</div>
            ) : active.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <CheckCircle2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm font-medium">Aucune dette enregistrée</p>
                <p className="text-xs mt-1">Ajoutez vos crédits, prêts et dettes pour suivre leur remboursement.</p>
                <Button size="sm" variant="outline" className="mt-3" onClick={openAdd}>
                  <Plus className="w-4 h-4 mr-1.5" /> Ajouter une dette
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {active.map(debt => {
                  const cat = DEBT_CATEGORIES[debt.category]
                  const progress = debt.initial_capital > 0
                    ? Math.round(((debt.initial_capital - debt.remaining_capital) / debt.initial_capital) * 100)
                    : 0
                  const interestLeft = calcInterestLeft(debt.remaining_capital, debt.interest_rate, debt.monthly_payment)
                  const monthsLeft = debt.remaining_capital > 0 && debt.monthly_payment > 0
                    ? Math.ceil(debt.remaining_capital / debt.monthly_payment)
                    : null
                  return (
                    <div key={debt.id} className="p-4 rounded-xl border border-border bg-background group hover:shadow-sm transition-shadow">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-xl" style={{ backgroundColor: cat.color + '22' }}>
                            {cat.icon}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-sm">{debt.name}</p>
                              <Badge style={{ backgroundColor: cat.color + '22', color: cat.color, borderColor: 'transparent' }}>{cat.label}</Badge>
                            </div>
                            {debt.interest_rate > 0 && (
                              <p className="text-xs text-muted-foreground mt-0.5">Taux : {debt.interest_rate}%</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(debt)}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate(debt.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>

                      {/* Barre de progression */}
                      <div className="mb-3">
                        <div className="flex justify-between text-xs text-muted-foreground mb-1">
                          <span>Remboursé : {formatCurrency(debt.initial_capital - debt.remaining_capital)}</span>
                          <span className="font-medium text-foreground">{progress}%</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-income rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-3 gap-3">
                        <div className="bg-gray-50 rounded-lg p-2 text-center">
                          <p className="text-xs text-muted-foreground">Restant</p>
                          <p className="font-semibold text-sm text-expense">{formatCurrency(debt.remaining_capital)}</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2 text-center">
                          <p className="text-xs text-muted-foreground">Mensualité</p>
                          <p className="font-semibold text-sm">{formatCurrency(debt.monthly_payment)}</p>
                        </div>
                        <div className="bg-gray-50 rounded-lg p-2 text-center">
                          <p className="text-xs text-muted-foreground">
                            {interestLeft > 0 ? 'Intérêts rest.' : 'Mois rest.'}
                          </p>
                          <p className="font-semibold text-sm text-orange-500">
                            {interestLeft > 0 ? formatCurrency(interestLeft) : (monthsLeft ? `${monthsLeft} mois` : '—')}
                          </p>
                        </div>
                      </div>

                      {debt.end_date && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Fin prévue : {new Date(debt.end_date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* TrendDown widget */}
        {active.length > 0 && (
          <Card className="border-blue-100 bg-blue-50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3">
                <TrendingDown className="w-5 h-5 text-blue-500 flex-shrink-0" />
                <div>
                  <p className="font-medium text-blue-800 text-sm">Stratégie de remboursement</p>
                  <p className="text-sm text-blue-700 mt-0.5">
                    À {formatCurrency(totalMonthly)}/mois, votre capital total passe de{' '}
                    <span className="font-semibold">{formatCurrency(totalInitial)}</span> à{' '}
                    <span className="font-semibold">{formatCurrency(totalRemaining)}</span> restant.
                    {totalInterestLeft > 0 && ` Intérêts totaux encore à payer : ${formatCurrency(totalInterestLeft)}.`}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editDebt ? 'Modifier la dette' : 'Nouvelle dette'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label>Nom *</Label>
              <Input placeholder="Crédit immobilier, prêt auto…" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <Label>Type</Label>
              <select
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value as DebtCategory }))}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                {Object.entries(DEBT_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>{v.icon} {v.label}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Capital initial *</Label>
                <Input type="number" step="100" placeholder="150000" value={form.initial_capital} onChange={e => setForm(f => ({ ...f, initial_capital: e.target.value, remaining_capital: f.remaining_capital || e.target.value }))} />
              </div>
              <div>
                <Label>Capital restant *</Label>
                <Input type="number" step="100" placeholder="120000" value={form.remaining_capital} onChange={e => setForm(f => ({ ...f, remaining_capital: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Taux d&apos;intérêt (%)</Label>
                <Input type="number" step="0.01" placeholder="1.5" value={form.interest_rate} onChange={e => setForm(f => ({ ...f, interest_rate: e.target.value }))} />
              </div>
              <div>
                <Label>Mensualité *</Label>
                <Input type="number" step="10" placeholder="800" value={form.monthly_payment} onChange={e => setForm(f => ({ ...f, monthly_payment: e.target.value }))} />
              </div>
            </div>
            <div>
              <Label>Date de fin (optionnel)</Label>
              <Input type="month" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))} />
            </div>
            <div>
              <Label>Notes</Label>
              <Input placeholder="Banque, numéro de contrat…" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <Button
              className="w-full"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || !form.name || !form.initial_capital || !form.monthly_payment}
            >
              {saveMutation.isPending ? 'Enregistrement…' : editDebt ? 'Mettre à jour' : 'Ajouter'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
