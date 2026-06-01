'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { SavingsGoalForm } from '@/components/forms/SavingsGoalForm'
import { ContributeForm } from '@/components/forms/ContributeForm'
import { formatCurrency } from '@/lib/utils/currency'
import { useToast } from '@/components/ui/toaster'
import { Plus, Target, Trash2, PiggyBank } from 'lucide-react'
import type { SavingsGoal } from '@/types/database'

export default function SavingsPage() {
  const [addOpen, setAddOpen] = useState(false)
  const [contributeOpen, setContributeOpen] = useState(false)
  const [selectedGoal, setSelectedGoal] = useState<SavingsGoal | null>(null)
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: goals = [], isLoading } = useQuery<SavingsGoal[]>({
    queryKey: ['savings-goals'],
    queryFn: async () => {
      const res = await fetch('/api/savings-goals')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/savings-goals/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['savings-goals'] })
      toast({ title: 'Objectif supprimé', variant: 'success' })
    },
  })

  const active = goals.filter(g => g.status === 'active')
  const completed = goals.filter(g => g.status === 'completed')
  const totalSaved = active.reduce((s, g) => s + g.current_amount, 0)
  const totalTarget = active.reduce((s, g) => s + g.target_amount, 0)

  return (
    <div className="flex flex-col h-full">
      <Header title="Objectifs d'épargne" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        <div className="grid grid-cols-3 gap-4">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total épargné</p>
            <p className="text-2xl font-bold text-saving">{formatCurrency(totalSaved)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Objectifs actifs</p>
            <p className="text-2xl font-bold">{active.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Objectifs atteints</p>
            <p className="text-2xl font-bold text-income">{completed.length} 🎉</p>
          </Card>
        </div>

        {/* Objectifs actifs */}
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <Target className="w-4 h-4 text-saving" /> Mes objectifs
            </CardTitle>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" /> Nouvel objectif
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
            ) : active.length === 0 ? (
              <div className="text-center py-12">
                <PiggyBank className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm mb-4">Aucun objectif d'épargne</p>
                <Button onClick={() => setAddOpen(true)}>
                  <Plus className="w-4 h-4 mr-1.5" /> Créer mon premier objectif
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {active.map((goal) => {
                  const pct = Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100))
                  const remaining = goal.target_amount - goal.current_amount
                  return (
                    <div key={goal.id} className="border border-border rounded-xl p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{goal.icon}</span>
                          <div>
                            <p className="font-semibold">{goal.name}</p>
                            {goal.description && <p className="text-xs text-muted-foreground">{goal.description}</p>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline" size="sm"
                            onClick={() => { setSelectedGoal(goal); setContributeOpen(true) }}
                          >
                            <PiggyBank className="w-3.5 h-3.5 mr-1.5" /> Épargner
                          </Button>
                          <Button
                            variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive"
                            onClick={() => { if (confirm('Supprimer cet objectif ?')) deleteMutation.mutate(goal.id) }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>

                      <div className="h-3 bg-secondary rounded-full overflow-hidden mb-2">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, background: goal.color }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold" style={{ color: goal.color }}>
                          {formatCurrency(goal.current_amount)}
                        </span>
                        <span className="text-muted-foreground text-xs">
                          {pct}% · reste {formatCurrency(remaining)}
                        </span>
                        <span className="font-semibold text-muted-foreground">
                          {formatCurrency(goal.target_amount)}
                        </span>
                      </div>

                      {goal.monthly_contribution && (
                        <p className="text-xs text-muted-foreground mt-2">
                          💡 Contribution suggérée : {formatCurrency(goal.monthly_contribution)}/mois
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Objectifs atteints */}
        {completed.length > 0 && (
          <Card>
            <CardHeader className="pb-4">
              <CardTitle className="text-base">🎉 Objectifs atteints</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {completed.map(goal => (
                  <div key={goal.id} className="flex items-center justify-between p-3 bg-income/5 border border-income/20 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{goal.icon}</span>
                      <div>
                        <p className="font-medium text-sm">{goal.name}</p>
                        <p className="text-xs text-muted-foreground">{formatCurrency(goal.current_amount)} économisés</p>
                      </div>
                    </div>
                    <Badge variant="income">Atteint ✓</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Nouvel objectif d'épargne</DialogTitle></DialogHeader>
          <SavingsGoalForm onSuccess={() => {
            setAddOpen(false)
            queryClient.invalidateQueries({ queryKey: ['savings-goals'] })
            toast({ title: 'Objectif créé !', variant: 'success' })
          }} />
        </DialogContent>
      </Dialog>

      <Dialog open={contributeOpen} onOpenChange={setContributeOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Épargner — {selectedGoal?.name}</DialogTitle>
          </DialogHeader>
          {selectedGoal && (
            <ContributeForm
              goal={selectedGoal}
              onSuccess={() => {
                setContributeOpen(false)
                queryClient.invalidateQueries({ queryKey: ['savings-goals'] })
                queryClient.invalidateQueries({ queryKey: ['dashboard'] })
                toast({ title: 'Contribution ajoutée !', variant: 'success' })
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
