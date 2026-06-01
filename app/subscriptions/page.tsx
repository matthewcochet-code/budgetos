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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CategorySelector } from '@/components/forms/CategorySelector'
import { formatCurrency } from '@/lib/utils/currency'
import { useToast } from '@/components/ui/toaster'
import { Plus, Trash2, CreditCard, RefreshCw, AlertCircle, ToggleLeft, ToggleRight, Pencil } from 'lucide-react'
import type { Subscription } from '@/types/database'

const FREQ_LABELS: Record<string, { label: string; color: string }> = {
  monthly: { label: 'Mensuel', color: 'bg-blue-100 text-blue-700' },
  annual:  { label: 'Annuel',  color: 'bg-purple-100 text-purple-700' },
  weekly:  { label: 'Hebdo',   color: 'bg-green-100 text-green-700' },
}

const SUB_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
  '#f97316', '#f59e0b', '#10b981', '#14b8a6', '#3b82f6',
]

function toMonthly(amount: number, freq: string) {
  if (freq === 'annual') return amount / 12
  if (freq === 'weekly') return amount * 4.33
  return amount
}

function daysUntil(dateStr: string) {
  const d = new Date(dateStr)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

const defaultForm = {
  name: '', amount: '', frequency: 'monthly', category_id: '',
  renewal_date: '', notes: '', color: '#6366f1',
}

export default function SubscriptionsPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editSub, setEditSub] = useState<Subscription | null>(null)
  const [form, setForm] = useState(defaultForm)
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: subs = [], isLoading } = useQuery<Subscription[]>({
    queryKey: ['subscriptions'],
    queryFn: async () => {
      const res = await fetch('/api/subscriptions')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      const url = editSub ? `/api/subscriptions/${editSub.id}` : '/api/subscriptions'
      const method = editSub ? 'PATCH' : 'POST'
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, amount: parseFloat(form.amount) }) })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] })
      toast({ title: editSub ? 'Abonnement mis à jour' : 'Abonnement ajouté', variant: 'success' })
      setDialogOpen(false)
      setEditSub(null)
      setForm(defaultForm)
    },
    onError: () => toast({ title: 'Erreur', variant: 'error' }),
  })

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const res = await fetch(`/api/subscriptions/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_active }) })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['subscriptions'] }),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/subscriptions/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subscriptions'] })
      toast({ title: 'Abonnement supprimé', variant: 'success' })
    },
  })

  const openAdd = () => { setEditSub(null); setForm(defaultForm); setDialogOpen(true) }
  const openEdit = (sub: Subscription) => {
    setEditSub(sub)
    setForm({ name: sub.name, amount: String(sub.amount), frequency: sub.frequency, category_id: sub.category_id ?? '', renewal_date: sub.renewal_date, notes: sub.notes ?? '', color: sub.color })
    setDialogOpen(true)
  }

  const active = subs.filter(s => s.is_active)
  const inactive = subs.filter(s => !s.is_active)
  const totalMonthly = active.reduce((sum, s) => sum + toMonthly(s.amount, s.frequency), 0)
  const totalAnnual = totalMonthly * 12
  const renewingSoon = active.filter(s => daysUntil(s.renewal_date) <= 7 && daysUntil(s.renewal_date) >= 0)

  return (
    <div className="flex flex-col h-full">
      <Header title="Abonnements" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Coût mensuel</p>
            <p className="text-2xl font-bold text-expense">{formatCurrency(totalMonthly)}</p>
            <p className="text-xs text-muted-foreground mt-1">{active.length} abonnement{active.length > 1 ? 's' : ''} actif{active.length > 1 ? 's' : ''}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Coût annuel</p>
            <p className="text-2xl font-bold">{formatCurrency(totalAnnual)}</p>
            <p className="text-xs text-muted-foreground mt-1">Projection 12 mois</p>
          </Card>
          <Card className="p-4 border-orange-200">
            <p className="text-xs text-muted-foreground mb-1">Renouvellements à venir</p>
            <p className={`text-2xl font-bold ${renewingSoon.length > 0 ? 'text-orange-500' : 'text-muted-foreground'}`}>{renewingSoon.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Dans les 7 prochains jours</p>
          </Card>
        </div>

        {/* Alertes renouvellement */}
        {renewingSoon.length > 0 && (
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="pt-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-orange-800 text-sm">Renouvellements imminents</p>
                  <div className="mt-1 space-y-0.5">
                    {renewingSoon.map(s => {
                      const days = daysUntil(s.renewal_date)
                      return (
                        <p key={s.id} className="text-sm text-orange-700">
                          <span className="font-medium">{s.name}</span> — {formatCurrency(s.amount)} · {days === 0 ? "aujourd'hui" : `dans ${days} jour${days > 1 ? 's' : ''}`}
                        </p>
                      )
                    })}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Liste abonnements actifs */}
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <RefreshCw className="w-4 h-4 text-primary" /> Abonnements actifs
            </CardTitle>
            <Button size="sm" onClick={openAdd}>
              <Plus className="w-4 h-4 mr-1.5" /> Ajouter
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full" />)}</div>
            ) : active.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <CreditCard className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Aucun abonnement actif</p>
                <Button size="sm" variant="outline" className="mt-3" onClick={openAdd}>
                  <Plus className="w-4 h-4 mr-1.5" /> Ajouter un abonnement
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {active.map(sub => {
                  const days = daysUntil(sub.renewal_date)
                  const freq = FREQ_LABELS[sub.frequency]
                  const monthly = toMonthly(sub.amount, sub.frequency)
                  return (
                    <div key={sub.id} className="flex items-center gap-4 p-3 rounded-xl border border-border bg-background hover:bg-gray-50 transition-colors group">
                      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: sub.color + '22' }}>
                        <CreditCard className="w-5 h-5" style={{ color: sub.color }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-sm truncate">{sub.name}</p>
                          <Badge className={`text-[10px] py-0 ${freq.color}`}>{freq.label}</Badge>
                          {days <= 3 && days >= 0 && (
                            <Badge className="text-[10px] py-0 bg-orange-100 text-orange-700">
                              {days === 0 ? "Aujourd'hui" : `J-${days}`}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Renouvellement : {new Date(sub.renewal_date).toLocaleDateString('fr-FR')}
                          {sub.frequency !== 'monthly' && ` · ${formatCurrency(monthly)}/mois`}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-semibold text-sm">{formatCurrency(sub.amount)}</p>
                        <p className="text-xs text-muted-foreground">{sub.frequency === 'annual' ? '/an' : sub.frequency === 'weekly' ? '/sem.' : '/mois'}</p>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(sub)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => toggleMutation.mutate({ id: sub.id, is_active: false })}>
                          <ToggleRight className="w-4 h-4 text-muted-foreground" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate(sub.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Abonnements inactifs */}
        {inactive.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-muted-foreground font-medium">Abonnements pausés ({inactive.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {inactive.map(sub => (
                  <div key={sub.id} className="flex items-center gap-4 p-3 rounded-xl border border-dashed border-border opacity-60 group">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-gray-100">
                      <CreditCard className="w-4 h-4 text-gray-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-muted-foreground truncate line-through">{sub.name}</p>
                    </div>
                    <p className="text-sm text-muted-foreground">{formatCurrency(sub.amount)}</p>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => toggleMutation.mutate({ id: sub.id, is_active: true })}>
                        <ToggleLeft className="w-4 h-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate(sub.id)}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Dialog ajout/édition */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editSub ? 'Modifier l\'abonnement' : 'Nouvel abonnement'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label>Nom *</Label>
              <Input placeholder="Netflix, Spotify…" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Montant *</Label>
                <Input type="number" step="0.01" placeholder="9.99" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              </div>
              <div>
                <Label>Fréquence</Label>
                <Select value={form.frequency} onValueChange={v => setForm(f => ({ ...f, frequency: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Hebdomadaire</SelectItem>
                    <SelectItem value="monthly">Mensuel</SelectItem>
                    <SelectItem value="annual">Annuel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Date de renouvellement *</Label>
              <Input type="date" value={form.renewal_date} onChange={e => setForm(f => ({ ...f, renewal_date: e.target.value }))} />
            </div>
            <div>
              <Label>Catégorie</Label>
              <CategorySelector value={form.category_id} onChange={v => setForm(f => ({ ...f, category_id: v }))} />
            </div>
            <div>
              <Label>Couleur</Label>
              <div className="flex gap-2 mt-1.5 flex-wrap">
                {SUB_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => setForm(f => ({ ...f, color: c }))}
                    className={`w-7 h-7 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-primary scale-110' : ''}`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
            <div>
              <Label>Notes</Label>
              <Input placeholder="Optionnel…" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
            <Button className="w-full" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !form.name || !form.amount || !form.renewal_date}>
              {saveMutation.isPending ? 'Enregistrement…' : editSub ? 'Mettre à jour' : 'Ajouter'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
