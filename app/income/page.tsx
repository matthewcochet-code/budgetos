'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useAppStore } from '@/store/app.store'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { IncomeForm } from '@/components/forms/IncomeForm'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'
import { useToast } from '@/components/ui/toaster'
import { Plus, Trash2, TrendingUp, Repeat } from 'lucide-react'
import type { MonthlyIncome } from '@/types/database'

const INCOME_TYPE_LABELS: Record<string, string> = {
  salary: 'Salaire', secondary: 'Revenu secondaire', exceptional: 'Exceptionnel',
  freelance: 'Freelance', investment: 'Investissement', rental: 'Location', other: 'Autre',
}

export default function IncomePage() {
  const { currentYear, currentMonth } = useAppStore()
  const [dialogOpen, setDialogOpen] = useState(false)
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: incomes = [], isLoading } = useQuery<MonthlyIncome[]>({
    queryKey: ['incomes', currentYear, currentMonth],
    queryFn: async () => {
      const res = await fetch(`/api/incomes?year=${currentYear}&month=${currentMonth}`)
      if (!res.ok) throw new Error('Erreur')
      return res.json()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/incomes/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Erreur suppression')
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incomes', currentYear, currentMonth] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', currentYear, currentMonth] })
      toast({ title: 'Revenu supprimé', variant: 'success' })
    },
    onError: () => toast({ title: 'Erreur lors de la suppression', variant: 'destructive' }),
  })

  const totalIncome = incomes.reduce((s, i) => s + i.amount, 0)
  const recurringIncome = incomes.filter(i => i.is_recurring).reduce((s, i) => s + i.amount, 0)

  return (
    <div className="flex flex-col h-full">
      <Header title="Revenus" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total revenus</p>
            <p className="text-2xl font-bold text-income">{formatCurrency(totalIncome)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Revenus récurrents</p>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(recurringIncome)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Revenus exceptionnels</p>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(totalIncome - recurringIncome)}</p>
          </Card>
        </div>

        {/* Liste */}
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-income" /> Mes revenus
            </CardTitle>
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-1.5" /> Ajouter un revenu
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
            ) : incomes.length === 0 ? (
              <div className="text-center py-12">
                <TrendingUp className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm mb-4">Aucun revenu enregistré ce mois</p>
                <Button onClick={() => setDialogOpen(true)}>
                  <Plus className="w-4 h-4 mr-1.5" /> Ajouter mon premier revenu
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {incomes.map((income) => (
                  <div key={income.id} className="flex items-center justify-between py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-income/10 flex items-center justify-center">
                        <TrendingUp className="w-4 h-4 text-income" />
                      </div>
                      <div>
                        <p className="font-medium text-sm">{income.name}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="secondary" className="text-[10px] py-0">
                            {INCOME_TYPE_LABELS[income.type] ?? income.type}
                          </Badge>
                          {income.is_recurring && (
                            <Badge variant="income" className="text-[10px] py-0 flex items-center gap-1">
                              <Repeat className="w-2.5 h-2.5" /> Récurrent
                            </Badge>
                          )}
                          {income.received_at && (
                            <span className="text-xs text-muted-foreground">{formatDate(income.received_at)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-lg font-semibold text-income">+{formatCurrency(income.amount)}</span>
                      <Button
                        variant="ghost" size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                        onClick={() => { if (confirm('Supprimer ce revenu ?')) deleteMutation.mutate(income.id) }}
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
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Ajouter un revenu</DialogTitle>
          </DialogHeader>
          <IncomeForm
            year={currentYear}
            month={currentMonth}
            onSuccess={() => {
              setDialogOpen(false)
              queryClient.invalidateQueries({ queryKey: ['incomes', currentYear, currentMonth] })
              queryClient.invalidateQueries({ queryKey: ['dashboard', currentYear, currentMonth] })
              toast({ title: 'Revenu ajouté !', variant: 'success' })
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}
