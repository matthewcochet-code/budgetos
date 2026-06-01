'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FixedChargeForm } from '@/components/forms/FixedChargeForm'
import { FixedChargeVersionForm } from '@/components/forms/FixedChargeVersionForm'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'
import { useToast } from '@/components/ui/toaster'
import { Plus, Repeat, Pencil, Trash2, History, ToggleLeft, ToggleRight } from 'lucide-react'
import type { FixedCharge } from '@/types/database'

export default function FixedChargesPage() {
  const [addOpen, setAddOpen] = useState(false)
  const [updateOpen, setUpdateOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [selectedCharge, setSelectedCharge] = useState<FixedCharge | null>(null)
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: charges = [], isLoading } = useQuery<FixedCharge[]>({
    queryKey: ['fixed-charges'],
    queryFn: async () => {
      const res = await fetch('/api/fixed-charges')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      const res = await fetch(`/api/fixed-charges/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: !isActive }),
      })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fixed-charges'] })
      toast({ title: 'Charge mise à jour', variant: 'success' })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/fixed-charges/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fixed-charges'] })
      toast({ title: 'Charge supprimée', variant: 'success' })
    },
  })

  const active = charges.filter(c => c.is_active)
  const inactive = charges.filter(c => !c.is_active)
  const totalMonthly = active.reduce((s, c) => s + c.current_amount, 0)

  return (
    <div className="flex flex-col h-full">
      <Header title="Charges fixes" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        <div className="grid grid-cols-3 gap-4">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total mensuel</p>
            <p className="text-2xl font-bold text-expense">{formatCurrency(totalMonthly)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Charges actives</p>
            <p className="text-2xl font-bold">{active.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total annuel</p>
            <p className="text-2xl font-bold">{formatCurrency(totalMonthly * 12)}</p>
          </Card>
        </div>

        {/* Info report automatique */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-start gap-3">
          <Repeat className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-blue-900">Report automatique</p>
            <p className="text-sm text-blue-700">
              Ces charges sont automatiquement ajoutées à vos dépenses chaque nouveau mois.
              Modifiez le montant pour garder l'historique des changements tarifaires.
            </p>
          </div>
        </div>

        {/* Charges actives */}
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <Repeat className="w-4 h-4 text-primary" /> Charges actives
            </CardTitle>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" /> Ajouter une charge
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20" />)}</div>
            ) : active.length === 0 ? (
              <div className="text-center py-10">
                <Repeat className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground mb-4">Aucune charge fixe (loyer, abonnements...)</p>
                <Button onClick={() => setAddOpen(true)}>
                  <Plus className="w-4 h-4 mr-1.5" /> Ajouter ma première charge
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {active.map((charge) => (
                  <div key={charge.id} className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Repeat className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{charge.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="outline" className="text-[10px] py-0">Actif</Badge>
                          {charge.day_of_month && (
                            <span className="text-xs text-muted-foreground">Le {charge.day_of_month} du mois</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-semibold text-expense mr-2">{formatCurrency(charge.current_amount)}/mois</span>
                      <Button
                        variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary"
                        title="Modifier le montant (nouvel historique)"
                        onClick={() => { setSelectedCharge(charge); setUpdateOpen(true) }}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary"
                        title="Voir l'historique des montants"
                        onClick={() => { setSelectedCharge(charge); setHistoryOpen(true) }}
                      >
                        <History className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-yellow-600"
                        title="Désactiver"
                        onClick={() => toggleMutation.mutate({ id: charge.id, isActive: charge.is_active })}
                      >
                        <ToggleRight className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => { if (confirm('Supprimer cette charge fixe ?')) deleteMutation.mutate(charge.id) }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Charges inactives */}
        {inactive.length > 0 && (
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base text-muted-foreground">Charges inactives ({inactive.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="divide-y divide-border">
                {inactive.map((charge) => (
                  <div key={charge.id} className="flex items-center justify-between py-3 opacity-60">
                    <div>
                      <p className="font-medium text-sm">{charge.name}</p>
                      <p className="text-xs text-muted-foreground">{formatCurrency(charge.current_amount)}/mois</p>
                    </div>
                    <Button
                      variant="ghost" size="sm" className="text-muted-foreground"
                      onClick={() => toggleMutation.mutate({ id: charge.id, isActive: charge.is_active })}
                    >
                      <ToggleLeft className="w-4 h-4 mr-1.5" /> Réactiver
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Dialogs */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Nouvelle charge fixe</DialogTitle></DialogHeader>
          <FixedChargeForm onSuccess={() => {
            setAddOpen(false)
            queryClient.invalidateQueries({ queryKey: ['fixed-charges'] })
            toast({ title: 'Charge ajoutée !', variant: 'success' })
          }} />
        </DialogContent>
      </Dialog>

      <Dialog open={updateOpen} onOpenChange={setUpdateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Modifier le montant — {selectedCharge?.name}</DialogTitle>
          </DialogHeader>
          {selectedCharge && (
            <FixedChargeVersionForm
              charge={selectedCharge}
              onSuccess={() => {
                setUpdateOpen(false)
                queryClient.invalidateQueries({ queryKey: ['fixed-charges'] })
                toast({ title: 'Montant mis à jour avec historique !', variant: 'success' })
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Historique — {selectedCharge?.name}</DialogTitle>
          </DialogHeader>
          {selectedCharge && <FixedChargeHistory chargeId={selectedCharge.id} />}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function FixedChargeHistory({ chargeId }: { chargeId: string }) {
  const { data: versions = [], isLoading } = useQuery({
    queryKey: ['fixed-charge-versions', chargeId],
    queryFn: async () => {
      const res = await fetch(`/api/fixed-charges/${chargeId}/versions`)
      return res.json()
    },
  })

  if (isLoading) return <div className="space-y-2"><Skeleton className="h-12" /><Skeleton className="h-12" /></div>

  return (
    <div className="space-y-3">
      {versions.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">Aucun historique</p>}
      {versions.map((v: any, i: number) => (
        <div key={v.id} className="flex items-center justify-between p-3 bg-secondary rounded-lg">
          <div>
            <p className="text-sm font-semibold">{formatCurrency(v.amount)}/mois</p>
            <p className="text-xs text-muted-foreground">
              Depuis le {formatDate(v.effective_from)}
              {v.effective_to ? ` → ${formatDate(v.effective_to)}` : ' (actuel)'}
            </p>
            {v.reason && <p className="text-xs text-muted-foreground italic mt-0.5">{v.reason}</p>}
          </div>
          {i === 0 && <Badge variant="income" className="text-[10px]">Actuel</Badge>}
        </div>
      ))}
    </div>
  )
}
