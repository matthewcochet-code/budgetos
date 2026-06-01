'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAppStore } from '@/store/app.store'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CategorySelector, ALL_CATEGORIES, getCategoryConfig } from '@/components/forms/CategorySelector'
import { formatCurrency } from '@/lib/utils/currency'
import { useToast } from '@/components/ui/toaster'
import { Plus, Trash2, Target, AlertTriangle, Pencil } from 'lucide-react'

interface EnvelopeWithSpent {
  id: string
  category_id: string
  amount_limit: number
  spent: number
  percentage: number
  month: number
  year: number
}

const MONTHS_FR = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre']

const defaultForm = { category_id: '', amount_limit: '' }

export default function BudgetPage() {
  const { currentYear, currentMonth } = useAppStore()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editEnv, setEditEnv] = useState<EnvelopeWithSpent | null>(null)
  const [form, setForm] = useState(defaultForm)
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: envelopes = [], isLoading } = useQuery<EnvelopeWithSpent[]>({
    queryKey: ['budget-envelopes', currentYear, currentMonth],
    queryFn: async () => {
      const res = await fetch(`/api/budget-envelopes?year=${currentYear}&month=${currentMonth}`)
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      const url = editEnv ? `/api/budget-envelopes/${editEnv.id}` : '/api/budget-envelopes'
      const method = editEnv ? 'PATCH' : 'POST'
      const body = editEnv
        ? { amount_limit: parseFloat(form.amount_limit) }
        : { category_id: form.category_id, month: currentMonth, year: currentYear, amount_limit: parseFloat(form.amount_limit) }
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget-envelopes'] })
      toast({ title: editEnv ? 'Enveloppe mise à jour' : 'Enveloppe créée', variant: 'success' })
      setDialogOpen(false)
      setEditEnv(null)
      setForm(defaultForm)
    },
    onError: () => toast({ title: 'Erreur', variant: 'error' }),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/budget-envelopes/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['budget-envelopes'] })
      toast({ title: 'Enveloppe supprimée', variant: 'success' })
    },
  })

  const openAdd = () => {
    setEditEnv(null)
    setForm(defaultForm)
    setDialogOpen(true)
  }

  const openEdit = (env: EnvelopeWithSpent) => {
    setEditEnv(env)
    setForm({ category_id: env.category_id, amount_limit: String(env.amount_limit) })
    setDialogOpen(true)
  }

  const over80 = envelopes.filter(e => e.percentage >= 80 && e.percentage < 100)
  const over100 = envelopes.filter(e => e.percentage >= 100)
  const totalBudget = envelopes.reduce((s, e) => s + e.amount_limit, 0)
  const totalSpent = envelopes.reduce((s, e) => s + e.spent, 0)
  const globalPct = totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0

  // Catégories déjà avec enveloppe ce mois
  const usedCategories = new Set(envelopes.map(e => e.category_id))

  const getBarColor = (pct: number) => {
    if (pct >= 100) return 'bg-red-500'
    if (pct >= 80) return 'bg-orange-400'
    return 'bg-primary'
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="Budget par enveloppes" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Résumé global */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Budget total</p>
            <p className="text-2xl font-bold">{formatCurrency(totalBudget)}</p>
            <p className="text-xs text-muted-foreground mt-1">{MONTHS_FR[currentMonth - 1]} {currentYear}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Dépensé</p>
            <p className={`text-2xl font-bold ${globalPct >= 100 ? 'text-expense' : globalPct >= 80 ? 'text-orange-500' : 'text-foreground'}`}>
              {formatCurrency(totalSpent)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{globalPct}% du budget</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Restant</p>
            <p className={`text-2xl font-bold ${totalBudget - totalSpent < 0 ? 'text-expense' : 'text-income'}`}>
              {formatCurrency(Math.max(0, totalBudget - totalSpent))}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{envelopes.length} enveloppe{envelopes.length > 1 ? 's' : ''}</p>
          </Card>
        </div>

        {/* Alertes */}
        {over100.length > 0 && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-red-800 text-sm">Budget dépassé</p>
                  <p className="text-sm text-red-700 mt-0.5">
                    {over100.map(e => `${e.category_id} (${e.percentage}%)`).join(', ')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {over80.length > 0 && (
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-orange-800 text-sm">Attention — plus de 80% du budget utilisé</p>
                  <p className="text-sm text-orange-700 mt-0.5">
                    {over80.map(e => `${e.category_id} (${e.percentage}%)`).join(', ')}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Enveloppes */}
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" /> Enveloppes — {MONTHS_FR[currentMonth - 1]} {currentYear}
            </CardTitle>
            <Button size="sm" onClick={openAdd}>
              <Plus className="w-4 h-4 mr-1.5" /> Ajouter
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>
            ) : envelopes.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Target className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Aucune enveloppe budgétaire ce mois</p>
                <p className="text-xs mt-1 max-w-xs mx-auto">Définissez un plafond par catégorie pour suivre vos dépenses.</p>
                <Button size="sm" variant="outline" className="mt-3" onClick={openAdd}>
                  <Plus className="w-4 h-4 mr-1.5" /> Créer une enveloppe
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {envelopes.sort((a, b) => b.percentage - a.percentage).map(env => {
                  const cat = getCategoryConfig(env.category_id)
                  const remaining = env.amount_limit - env.spent
                  const barColor = getBarColor(env.percentage)
                  return (
                    <div key={env.id} className="group">
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="text-base">{cat.icon}</span>
                          <span className="text-sm font-medium">{env.category_id}</span>
                          {env.percentage >= 100 && (
                            <span className="text-[10px] font-bold bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full">Dépassé</span>
                          )}
                          {env.percentage >= 80 && env.percentage < 100 && (
                            <span className="text-[10px] font-bold bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full">Attention</span>
                          )}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm text-muted-foreground">
                            {formatCurrency(env.spent)} / {formatCurrency(env.amount_limit)}
                          </span>
                          <span className={`text-sm font-semibold ${env.percentage >= 100 ? 'text-expense' : 'text-muted-foreground'}`}>
                            {env.percentage}%
                          </span>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openEdit(env)}>
                              <Pencil className="w-3 h-3" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate(env.id)}>
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                      {/* Progress bar */}
                      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                          style={{ width: `${Math.min(100, env.percentage)}%` }}
                        />
                      </div>
                      <div className="flex justify-between mt-1">
                        <span className="text-xs text-muted-foreground">
                          {remaining >= 0 ? `${formatCurrency(remaining)} restant` : `${formatCurrency(Math.abs(remaining))} de dépassement`}
                        </span>
                        <span className="text-xs text-muted-foreground">Plafond : {formatCurrency(env.amount_limit)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editEnv ? 'Modifier l\'enveloppe' : 'Nouvelle enveloppe'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            {!editEnv && (
              <div>
                <Label>Catégorie *</Label>
                <CategorySelector
                  value={form.category_id}
                  onChange={v => setForm(f => ({ ...f, category_id: v }))}
                />
                {usedCategories.has(form.category_id) && form.category_id && (
                  <p className="text-xs text-orange-600 mt-1">Une enveloppe existe déjà pour cette catégorie ce mois. Elle sera mise à jour.</p>
                )}
              </div>
            )}
            {editEnv && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-gray-50">
                <span className="text-xl">{getCategoryConfig(editEnv.category_id).icon}</span>
                <span className="font-medium">{editEnv.category_id}</span>
              </div>
            )}
            <div>
              <Label>Plafond mensuel *</Label>
              <Input type="number" step="1" placeholder="200" value={form.amount_limit} onChange={e => setForm(f => ({ ...f, amount_limit: e.target.value }))} />
            </div>
            <Button
              className="w-full"
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || !form.amount_limit || (!editEnv && !form.category_id)}
            >
              {saveMutation.isPending ? 'Enregistrement…' : editEnv ? 'Mettre à jour' : 'Créer'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
