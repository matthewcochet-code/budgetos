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
import { ExpenseForm } from '@/components/forms/ExpenseForm'
import { CategorySelector, ALL_CATEGORIES } from '@/components/forms/CategorySelector'
import { ExportButton } from '@/components/export/export-button'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'
import { useToast } from '@/components/ui/toaster'
import { Plus, Trash2, CreditCard, Search, Filter, CheckSquare, Square } from 'lucide-react'
import type { MonthlyExpense } from '@/types/database'
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts"

const SOURCE_LABELS: Record<string, { label: string; color: string }> = {
  manual:         { label: 'Manuel',      color: 'bg-gray-100 text-gray-600' },
  fixed_charge:   { label: 'Charge fixe', color: 'bg-blue-100 text-blue-700' },
  recurring_rule: { label: 'Recurrent',   color: 'bg-purple-100 text-purple-700' },
  import:         { label: 'Import',      color: 'bg-orange-100 text-orange-700' },
}

export default function ExpensesPage() {
  const { currentYear, currentMonth } = useAppStore()
  const [dialogOpen, setDialogOpen]         = useState(false)
  const [search, setSearch]                 = useState('')
  const [filterCategory, setFilterCategory] = useState<string>('all')
  const [selectedIds, setSelectedIds]       = useState<Set<string>>(new Set())
  const [bulkCategory, setBulkCategory]     = useState<string>('')
  const [showBulkBar, setShowBulkBar]       = useState(false)
  const queryClient = useQueryClient()
  const { toast }   = useToast()

  useKeyboardShortcuts({ onNewExpense: () => setDialogOpen(true) });

  const month = `${currentYear}-${String(currentMonth).padStart(2, '0')}`

  const { data: expenses = [], isLoading } = useQuery<MonthlyExpense[]>({
    queryKey: ['expenses', currentYear, currentMonth],
    queryFn: async () => {
      const res = await fetch('/api/expenses?year=' + currentYear + '&month=' + currentMonth)
      if (!res.ok) throw new Error('Erreur')
      return res.json()
    },
  })

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, category }: { id: string; category: string }) => {
      const res = await fetch('/api/expenses/' + id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category_id: category }),
      })
      if (!res.ok) throw new Error('Erreur mise a jour')
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', currentYear, currentMonth] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', currentYear, currentMonth] })
      toast({ title: 'Categorie mise a jour', variant: 'success' })
    },
    onError: () => toast({ title: 'Erreur lors de la mise a jour', variant: 'destructive' }),
  })

  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ ids, category }: { ids: string[]; category: string }) => {
      await Promise.all(ids.map(id =>
        fetch('/api/expenses/' + id, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category_id: category }),
        })
      ))
    },
    onSuccess: (_, { ids, category }) => {
      queryClient.invalidateQueries({ queryKey: ['expenses', currentYear, currentMonth] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', currentYear, currentMonth] })
      setSelectedIds(new Set())
      setShowBulkBar(false)
      toast({ title: ids.length + ' depenses recategorisees en "' + category + '"', variant: 'success' })
    },
    onError: () => toast({ title: 'Erreur lors de la mise a jour groupee', variant: 'destructive' }),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch('/api/expenses/' + id, { method: 'DELETE' })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['expenses', currentYear, currentMonth] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', currentYear, currentMonth] })
      toast({ title: 'Depense supprimee', variant: 'success' })
    },
  })

  const filtered = expenses.filter(e => {
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase())
    const matchCat    = filterCategory === 'all' || (e.category_id ?? 'Autre') === filterCategory
    return matchSearch && matchCat
  })

  const total         = expenses.reduce((s, e) => s + Number(e.amount), 0)
  const fixedTotal    = expenses.filter(e => e.source === 'fixed_charge').reduce((s, e) => s + Number(e.amount), 0)
  const variableTotal = total - fixedTotal
  const presentCategories = Array.from(new Set(expenses.map(e => e.category_id ?? 'Autre')))

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      setShowBulkBar(next.size > 0)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set()); setShowBulkBar(false)
    } else {
      setSelectedIds(new Set(filtered.map(e => e.id))); setShowBulkBar(true)
    }
  }

  const handleBulkCategorize = () => {
    if (!bulkCategory || selectedIds.size === 0) {
      toast({ title: 'Selectionnez une categorie', variant: 'destructive' }); return
    }
    bulkUpdateMutation.mutate({ ids: Array.from(selectedIds), category: bulkCategory })
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="Depenses" />
      <div className="flex-1 overflow-y-auto p-6 space-y-5">

        <div className="grid grid-cols-3 gap-4">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total depenses</p>
            <p className="text-2xl font-bold text-expense">{formatCurrency(total)}</p>
            <p className="text-xs text-muted-foreground mt-1">{expenses.length} operation{expenses.length > 1 ? 's' : ''}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Charges fixes</p>
            <p className="text-2xl font-bold">{formatCurrency(fixedTotal)}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Depenses variables</p>
            <p className="text-2xl font-bold">{formatCurrency(variableTotal)}</p>
          </Card>
        </div>

        {showBulkBar && (
          <div className="flex items-center gap-3 p-3 bg-primary/5 border border-primary/20 rounded-xl">
            <span className="text-sm font-medium text-primary">
              {selectedIds.size} operation{selectedIds.size > 1 ? 's' : ''} selectionnee{selectedIds.size > 1 ? 's' : ''}
            </span>
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-sm text-muted-foreground">Recategoriser en :</span>
              <CategorySelector value={bulkCategory || 'Autre'} onChange={setBulkCategory} compact />
              <Button size="sm" onClick={handleBulkCategorize} disabled={bulkUpdateMutation.isPending}>Appliquer</Button>
              <Button size="sm" variant="ghost" onClick={() => { setSelectedIds(new Set()); setShowBulkBar(false) }}>Annuler</Button>
            </div>
          </div>
        )}

        <Card>
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-expense" />
              Mes depenses ({filtered.length})
            </CardTitle>
            <div className="flex items-center gap-2">
              <ExportButton month={month} />
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Rechercher..."
                  className="pl-8 h-8 w-44 text-sm"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
              <Button size="sm" onClick={() => setDialogOpen(true)}>
                <Plus className="w-4 h-4 mr-1.5" /> Ajouter
              </Button>
            </div>
          </CardHeader>

          <div className="px-6 pb-3 flex items-center gap-2 flex-wrap">
            <Filter className="w-3.5 h-3.5 text-muted-foreground" />
            <button
              onClick={() => setFilterCategory('all')}
              className={'px-2.5 py-1 rounded-full text-xs font-medium transition-colors ' +
                (filterCategory === 'all' ? 'bg-primary text-white' : 'bg-secondary text-muted-foreground hover:bg-secondary/80')}
            >
              Tout ({expenses.length})
            </button>
            {presentCategories.map(cat => {
              const catDef = ALL_CATEGORIES.find(c => c.value === cat)
              const count  = expenses.filter(e => (e.category_id ?? 'Autre') === cat).length
              return (
                <button key={cat} onClick={() => setFilterCategory(cat)}
                  className={'px-2.5 py-1 rounded-full text-xs font-medium transition-colors ' +
                    (filterCategory === cat ? 'bg-primary text-white' : 'bg-secondary text-muted-foreground hover:bg-secondary/80')}
                >
                  {catDef?.icon} {cat} ({count})
                </button>
              )
            })}
          </div>

          <CardContent className="pt-0">
            {isLoading ? (
              <div className="space-y-3">{[0,1,2,3,4].map(i => <Skeleton key={i} className="h-16" />)}</div>
            ) : filtered.length === 0 ? (
              <div className="text-center py-12">
                <CreditCard className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm mb-4">
                  {search || filterCategory !== 'all' ? 'Aucune depense trouvee' : 'Aucune depense ce mois'}
                </p>
                {!search && filterCategory === 'all' && (
                  <Button onClick={() => setDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-1.5" /> Ajouter une depense
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3 pb-2 border-b border-border mb-1">
                  <button onClick={toggleSelectAll} className="text-muted-foreground hover:text-primary transition-colors shrink-0">
                    {selectedIds.size === filtered.length && filtered.length > 0
                      ? <CheckSquare className="w-4 h-4 text-primary" />
                      : <Square className="w-4 h-4" />}
                  </button>
                  <span className="text-xs text-muted-foreground flex-1">Operation</span>
                  <span className="text-xs text-muted-foreground w-32">Categorie</span>
                  <span className="text-xs text-muted-foreground w-20 text-right">Montant</span>
                  <span className="w-8"></span>
                </div>

                <div className="divide-y divide-border/60">
                  {filtered.map(expense => {
                    const isSelected = selectedIds.has(expense.id)
                    const srcCfg = SOURCE_LABELS[expense.source] ?? SOURCE_LABELS.manual
                    return (
                      <div key={expense.id}
                        className={'flex items-center gap-3 py-3 transition-colors rounded-lg px-1 -mx-1 ' +
                          (isSelected ? 'bg-primary/5' : 'hover:bg-secondary/30')}
                      >
                        <button onClick={() => toggleSelect(expense.id)} className="text-muted-foreground hover:text-primary transition-colors shrink-0">
                          {isSelected ? <CheckSquare className="w-4 h-4 text-primary" /> : <Square className="w-4 h-4" />}
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate" title={expense.name}>{expense.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-muted-foreground">{formatDate(expense.date)}</span>
                            {expense.source !== 'manual' && (
                              <span className={'text-[10px] px-1.5 py-0.5 rounded font-medium ' + srcCfg.color}>{srcCfg.label}</span>
                            )}
                          </div>
                        </div>
                        <div className="w-36 shrink-0">
                          <CategorySelector
                            value={expense.category_id ?? 'Autre'}
                            onChange={(cat) => updateCategoryMutation.mutate({ id: expense.id, category: cat })}
                            loading={updateCategoryMutation.isPending}
                            compact
                          />
                        </div>
                        <span className="text-sm font-semibold text-expense w-20 text-right shrink-0">
                          -{formatCurrency(Number(expense.amount))}
                        </span>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive shrink-0"
                          onClick={() => { if (confirm('Supprimer cette depense ?')) deleteMutation.mutate(expense.id) }}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    )
                  })}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Ajouter une depense</DialogTitle></DialogHeader>
          <ExpenseForm
            year={currentYear}
            month={currentMonth}
            onSuccess={() => {
              setDialogOpen(false)
              queryClient.invalidateQueries({ queryKey: ['expenses', currentYear, currentMonth] })
              queryClient.invalidateQueries({ queryKey: ['dashboard', currentYear, currentMonth] })
              toast({ title: 'Depense ajoutee !', variant: 'success' })
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}