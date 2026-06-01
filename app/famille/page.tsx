'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toaster'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'
import { Users, Plus, Copy, UserPlus, Home, CreditCard, Crown } from 'lucide-react'
import { CategorySelector } from '@/components/forms/CategorySelector'

function CreateHouseholdForm({ onSuccess }: { onSuccess: () => void }) {
  const [name, setName]     = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const res = await fetch('/api/famille', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    })
    setLoading(false)
    if (res.ok) onSuccess()
    else toast({ title: 'Erreur lors de la création', variant: 'destructive' })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Nom du foyer</Label>
        <Input placeholder="Ex: Famille Dupont, Coloc Paris..." value={name} onChange={e => setName(e.target.value)} required />
      </div>
      <Button type="submit" className="w-full" loading={loading}>Créer le foyer</Button>
    </form>
  )
}

function JoinHouseholdForm({ onSuccess }: { onSuccess: () => void }) {
  const [code, setCode]       = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const res = await fetch('/api/famille/join', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ invite_code: code }),
    })
    setLoading(false)
    if (res.ok) onSuccess()
    else {
      const err = await res.json()
      toast({ title: err.error ?? 'Code invalide', variant: 'destructive' })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Code d'invitation</Label>
        <Input
          placeholder="Ex: a1b2c3d4"
          value={code}
          onChange={e => setCode(e.target.value.toLowerCase())}
          className="font-mono text-center text-lg tracking-widest"
          maxLength={8}
          required
        />
        <p className="text-xs text-muted-foreground">Demandez le code à l'administrateur du foyer</p>
      </div>
      <Button type="submit" className="w-full" loading={loading}>Rejoindre le foyer</Button>
    </form>
  )
}

function AddExpenseForm({ householdId, onSuccess }: { householdId: string; onSuccess: () => void }) {
  const [name, setName]         = useState('')
  const [amount, setAmount]     = useState('')
  const [category, setCategory] = useState('Autre')
  const [splitMode, setSplitMode] = useState('equal')
  const [loading, setLoading]   = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const res = await fetch('/api/famille/invite', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        household_id: householdId,
        name, amount: parseFloat(amount),
        category_id: category,
        split_mode: splitMode,
      }),
    })
    setLoading(false)
    if (res.ok) onSuccess()
    else toast({ title: 'Erreur lors de l\'ajout', variant: 'destructive' })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Dépense *</Label>
        <Input placeholder="Ex: Courses, Loyer, EDF..." value={name} onChange={e => setName(e.target.value)} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Montant (€) *</Label>
          <Input type="number" step="0.01" min="0" placeholder="0.00" value={amount} onChange={e => setAmount(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label>Répartition</Label>
          <select
            value={splitMode}
            onChange={e => setSplitMode(e.target.value)}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="equal">Parts égales</option>
            <option value="paid_by_one">Payé par moi</option>
          </select>
        </div>
      </div>
      <div className="space-y-2">
        <Label>Catégorie</Label>
        <CategorySelector value={category} onChange={setCategory} />
      </div>
      <Button type="submit" className="w-full" loading={loading}>Ajouter la dépense</Button>
    </form>
  )
}

export default function FamillePage() {
  const [createOpen, setCreateOpen] = useState(false)
  const [joinOpen, setJoinOpen]     = useState(false)
  const [expenseOpen, setExpenseOpen] = useState(false)
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data, isLoading } = useQuery<any>({
    queryKey: ['household'],
    queryFn: async () => {
      const res = await fetch('/api/famille')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const household = data?.household
  const members   = data?.members ?? []
  const expenses  = data?.expenses ?? []
  const myRole    = data?.myRole

  const totalExpenses = expenses.reduce((s: number, e: any) => s + Number(e.amount), 0)
  const myShare       = members.length > 0 ? totalExpenses / members.length : 0

  const copyCode = () => {
    navigator.clipboard.writeText(household?.invite_code ?? '')
    toast({ title: 'Code copié !', variant: 'success' })
  }

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['household'] })
  }

  return (
    <div className="flex flex-col h-full">
      <Header title="Budget famille" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-32" />
            <Skeleton className="h-64" />
          </div>
        ) : !household ? (
          /* Pas encore de foyer */
          <div className="flex flex-col items-center justify-center min-h-96">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Users className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-semibold mb-2">Budget famille</h2>
            <p className="text-muted-foreground text-sm text-center mb-8 max-w-sm">
              Gérez les dépenses communes avec votre famille ou vos colocataires.
              Créez un foyer ou rejoignez-en un avec un code d'invitation.
            </p>
            <div className="flex gap-3">
              <Button onClick={() => setCreateOpen(true)}>
                <Home className="w-4 h-4 mr-1.5" /> Créer un foyer
              </Button>
              <Button variant="outline" onClick={() => setJoinOpen(true)}>
                <UserPlus className="w-4 h-4 mr-1.5" /> Rejoindre avec un code
              </Button>
            </div>
          </div>
        ) : (
          <>
            {/* Infos foyer */}
            <div className="grid grid-cols-4 gap-4">
              <Card className="p-5 col-span-2">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Home className="w-4 h-4 text-primary" />
                      <p className="font-semibold">{household.name}</p>
                      {myRole === 'admin' && <Crown className="w-3.5 h-3.5 text-yellow-500" />}
                    </div>
                    <p className="text-sm text-muted-foreground">{members.length} membre{members.length > 1 ? 's' : ''}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground mb-1">Code d'invitation</p>
                    <button
                      onClick={copyCode}
                      className="flex items-center gap-1.5 font-mono text-sm bg-secondary px-2.5 py-1.5 rounded-lg hover:bg-secondary/80 transition-colors"
                    >
                      {household.invite_code}
                      <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                    </button>
                  </div>
                </div>
              </Card>
              <Card className="p-5">
                <p className="text-xs text-muted-foreground mb-1">Total dépenses communes</p>
                <p className="text-2xl font-bold text-expense">{formatCurrency(totalExpenses)}</p>
              </Card>
              <Card className="p-5">
                <p className="text-xs text-muted-foreground mb-1">Ma quote-part</p>
                <p className="text-2xl font-bold text-primary">{formatCurrency(myShare)}</p>
                <p className="text-xs text-muted-foreground mt-1">Répartition égale</p>
              </Card>
            </div>

            {/* Membres */}
            <Card>
              <CardHeader className="pb-4 flex-row items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Users className="w-4 h-4" /> Membres
                </CardTitle>
                <Button variant="outline" size="sm" onClick={() => setJoinOpen(true)}>
                  <UserPlus className="w-3.5 h-3.5 mr-1.5" /> Inviter
                </Button>
              </CardHeader>
              <CardContent>
                <div className="flex gap-3 flex-wrap">
                  {members.map((m: any) => (
                    <div key={m.id} className="flex items-center gap-2 bg-secondary px-3 py-2 rounded-xl">
                      <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                        {(m.profiles?.name ?? m.profiles?.email ?? '?').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{m.profiles?.name ?? m.profiles?.email ?? 'Membre'}</p>
                        <p className="text-[10px] text-muted-foreground capitalize">{m.role}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Dépenses communes */}
            <Card>
              <CardHeader className="pb-4 flex-row items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <CreditCard className="w-4 h-4" /> Dépenses communes ({expenses.length})
                </CardTitle>
                <Button size="sm" onClick={() => setExpenseOpen(true)}>
                  <Plus className="w-4 h-4 mr-1.5" /> Ajouter
                </Button>
              </CardHeader>
              <CardContent>
                {expenses.length === 0 ? (
                  <div className="text-center py-10">
                    <CreditCard className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                    <p className="text-sm text-muted-foreground mb-4">Aucune dépense commune pour l'instant</p>
                    <Button onClick={() => setExpenseOpen(true)}>
                      <Plus className="w-4 h-4 mr-1.5" /> Ajouter une dépense
                    </Button>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {expenses.map((exp: any) => (
                      <div key={exp.id} className="flex items-center justify-between py-3">
                        <div>
                          <p className="text-sm font-medium">{exp.name}</p>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs text-muted-foreground">{formatDate(exp.date)}</span>
                            {exp.category_id && (
                              <Badge variant="secondary" className="text-[10px] py-0">{exp.category_id}</Badge>
                            )}
                            <Badge variant="outline" className="text-[10px] py-0">
                              {exp.split_mode === 'equal' ? 'Parts égales' : 'Payé par moi'}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-expense">{formatCurrency(Number(exp.amount))}</p>
                          {exp.split_mode === 'equal' && members.length > 0 && (
                            <p className="text-xs text-muted-foreground">
                              {formatCurrency(Number(exp.amount) / members.length)} / pers.
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Créer un foyer</DialogTitle></DialogHeader>
          <CreateHouseholdForm onSuccess={() => { setCreateOpen(false); refresh() }} />
        </DialogContent>
      </Dialog>

      <Dialog open={joinOpen} onOpenChange={setJoinOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Rejoindre un foyer</DialogTitle></DialogHeader>
          <JoinHouseholdForm onSuccess={() => { setJoinOpen(false); refresh() }} />
        </DialogContent>
      </Dialog>

      <Dialog open={expenseOpen} onOpenChange={setExpenseOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Ajouter une dépense commune</DialogTitle></DialogHeader>
          {household && (
            <AddExpenseForm
              householdId={household.id}
              onSuccess={() => { setExpenseOpen(false); refresh() }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
