'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { CategorySelector, ALL_CATEGORIES, getCategoryConfig } from '@/components/forms/CategorySelector'
import { useToast } from '@/components/ui/toaster'
import { Plus, Trash2, Zap, CheckCircle2, XCircle, ArrowUpDown, ToggleLeft, ToggleRight } from 'lucide-react'
import type { CategoryRule } from '@/types/database'

const defaultForm = { pattern: '', category_id: '', priority: '0' }

export default function CategoryRulesPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editRule, setEditRule] = useState<CategoryRule | null>(null)
  const [form, setForm] = useState(defaultForm)
  const [testLabel, setTestLabel] = useState('')
  const [testResult, setTestResult] = useState<{ matched: boolean; category_id: string | null; rule: CategoryRule | null } | null>(null)
  const [testing, setTesting] = useState(false)
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: rules = [], isLoading } = useQuery<CategoryRule[]>({
    queryKey: ['category-rules'],
    queryFn: async () => {
      const res = await fetch('/api/category-rules')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const saveMutation = useMutation({
    mutationFn: async () => {
      const url = editRule ? `/api/category-rules/${editRule.id}` : '/api/category-rules'
      const method = editRule ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, priority: parseInt(form.priority) }),
      })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['category-rules'] })
      toast({ title: editRule ? 'Règle mise à jour' : 'Règle créée', variant: 'success' })
      setDialogOpen(false)
      setEditRule(null)
      setForm(defaultForm)
    },
    onError: () => toast({ title: 'Erreur', variant: 'error' }),
  })

  const toggleMutation = useMutation({
    mutationFn: async ({ id, is_active }: { id: string; is_active: boolean }) => {
      const res = await fetch(`/api/category-rules/${id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ is_active }) })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['category-rules'] }),
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/category-rules/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['category-rules'] })
      toast({ title: 'Règle supprimée', variant: 'success' })
    },
  })

  const handleTest = async () => {
    if (!testLabel.trim()) return
    setTesting(true)
    try {
      const res = await fetch('/api/category-rules/test', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label: testLabel }),
      })
      const data = await res.json()
      setTestResult(data)
    } finally {
      setTesting(false)
    }
  }

  const openEdit = (rule: CategoryRule) => {
    setEditRule(rule)
    setForm({ pattern: rule.pattern, category_id: rule.category_id, priority: String(rule.priority) })
    setDialogOpen(true)
  }

  const openAdd = () => { setEditRule(null); setForm(defaultForm); setDialogOpen(true) }

  const activeRules = rules.filter(r => r.is_active)
  const inactiveRules = rules.filter(r => !r.is_active)

  return (
    <div className="flex flex-col h-full">
      <Header title="Règles de catégorisation" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4">
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Règles actives</p>
            <p className="text-2xl font-bold text-primary">{activeRules.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Règles total</p>
            <p className="text-2xl font-bold">{rules.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Auto-catégorisation</p>
            <p className={`text-2xl font-bold ${activeRules.length > 0 ? 'text-income' : 'text-muted-foreground'}`}>
              {activeRules.length > 0 ? 'Active' : 'Inactive'}
            </p>
          </Card>
        </div>

        {/* Zone de test */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Zap className="w-4 h-4 text-yellow-500" /> Tester un libellé en live
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3">
              <Input
                placeholder="Ex: NETFLIX, CARTE SUPERMARCHE, SPF LIDL…"
                value={testLabel}
                onChange={e => { setTestLabel(e.target.value); setTestResult(null) }}
                onKeyDown={e => e.key === 'Enter' && handleTest()}
                className="flex-1"
              />
              <Button onClick={handleTest} disabled={testing || !testLabel.trim()} variant="outline">
                {testing ? 'Test…' : 'Tester'}
              </Button>
            </div>
            {testResult && (
              <div className={`mt-3 p-3 rounded-lg flex items-center gap-3 ${testResult.matched ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                {testResult.matched ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
                    <div>
                      <p className="text-sm font-medium text-green-800">Règle trouvée : &quot;{testResult.rule?.pattern}&quot;</p>
                      <p className="text-sm text-green-700">
                        Catégorie assignée : <span className="font-semibold">{testResult.category_id}</span>
                        {testResult.rule && <span className="ml-2 text-xs opacity-70">(priorité {testResult.rule.priority})</span>}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />
                    <p className="text-sm text-red-700">Aucune règle ne correspond. La catégorie &quot;Autre&quot; sera utilisée.</p>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Liste des règles */}
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <ArrowUpDown className="w-4 h-4 text-primary" /> Mes règles
            </CardTitle>
            <Button size="sm" onClick={openAdd}>
              <Plus className="w-4 h-4 mr-1.5" /> Nouvelle règle
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[1,2,3].map(i => <Skeleton key={i} className="h-14 w-full" />)}</div>
            ) : rules.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <Zap className="w-10 h-10 mx-auto mb-3 opacity-30" />
                <p className="text-sm">Aucune règle de catégorisation</p>
                <p className="text-xs mt-1 max-w-xs mx-auto">Les règles s&apos;appliquent automatiquement lors de l&apos;import CSV et à chaque nouvelle transaction.</p>
                <Button size="sm" variant="outline" className="mt-3" onClick={openAdd}>
                  <Plus className="w-4 h-4 mr-1.5" /> Créer une règle
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {rules.map(rule => {
                  const cat = getCategoryConfig(rule.category_id)
                  return (
                    <div key={rule.id} className={`flex items-center gap-4 p-3 rounded-xl border transition-colors group ${rule.is_active ? 'bg-background border-border hover:bg-gray-50' : 'opacity-50 border-dashed bg-gray-50'}`}>
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-lg" style={{ backgroundColor: cat.color + '22' }}>
                        {cat.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <code className="text-sm font-mono font-medium bg-gray-100 px-2 py-0.5 rounded">{rule.pattern}</code>
                          <span className="text-muted-foreground text-xs">→</span>
                          <Badge style={{ backgroundColor: cat.color + '22', color: cat.color, borderColor: 'transparent' }}>
                            {cat.icon} {rule.category_id}
                          </Badge>
                          {rule.priority > 0 && (
                            <span className="text-[10px] text-muted-foreground bg-gray-100 px-1.5 py-0.5 rounded">Priorité {rule.priority}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(rule)}>
                          <span className="text-xs">✎</span>
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => toggleMutation.mutate({ id: rule.id, is_active: !rule.is_active })}>
                          {rule.is_active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate(rule.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
            {inactiveRules.length > 0 && (
              <p className="text-xs text-muted-foreground mt-3 text-center">{inactiveRules.length} règle{inactiveRules.length > 1 ? 's' : ''} désactivée{inactiveRules.length > 1 ? 's' : ''}</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editRule ? 'Modifier la règle' : 'Nouvelle règle'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label>Pattern (libellé à détecter) *</Label>
              <Input
                placeholder="Ex: NETFLIX, LIDL, ORANGE…"
                value={form.pattern}
                onChange={e => setForm(f => ({ ...f, pattern: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground mt-1">La détection est insensible à la casse.</p>
            </div>
            <div>
              <Label>Catégorie cible *</Label>
              <CategorySelector value={form.category_id} onChange={v => setForm(f => ({ ...f, category_id: v }))} />
            </div>
            <div>
              <Label>Priorité</Label>
              <Input
                type="number" min="0" max="100"
                placeholder="0"
                value={form.priority}
                onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
              />
              <p className="text-xs text-muted-foreground mt-1">Priorité plus haute = appliquée en premier.</p>
            </div>
            <Button className="w-full" onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending || !form.pattern || !form.category_id}>
              {saveMutation.isPending ? 'Enregistrement…' : editRule ? 'Mettre à jour' : 'Créer la règle'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
