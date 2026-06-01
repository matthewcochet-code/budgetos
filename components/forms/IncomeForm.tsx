'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/ui/toaster'

interface Props { year: number; month: number; onSuccess: () => void }

const INCOME_TYPES = [
  { value: 'salary', label: '💼 Salaire' },
  { value: 'secondary', label: '💰 Revenu secondaire' },
  { value: 'exceptional', label: '🎁 Exceptionnel' },
  { value: 'freelance', label: '🖥️ Freelance' },
  { value: 'investment', label: '📈 Investissement' },
  { value: 'rental', label: '🏠 Location' },
  { value: 'other', label: '➕ Autre' },
]

export function IncomeForm({ year, month, onSuccess }: Props) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [type, setType] = useState('salary')
  const [isRecurring, setIsRecurring] = useState(false)
  const [receivedAt, setReceivedAt] = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()
  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !amount || isNaN(parseFloat(amount))) {
      toast({ title: 'Veuillez remplir tous les champs', variant: 'destructive' })
      return
    }
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const res = await fetch('/api/incomes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name, amount: parseFloat(amount), type,
        is_recurring: isRecurring,
        received_at: receivedAt || null,
        year, month,
      }),
    })

    setLoading(false)
    if (res.ok) {
      onSuccess()
    } else {
      toast({ title: 'Erreur lors de l\'ajout', variant: 'destructive' })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Nom du revenu</Label>
        <Input placeholder="Ex: Salaire mensuel" value={name} onChange={e => setName(e.target.value)} required />
      </div>

      <div className="space-y-2">
        <Label>Montant (€)</Label>
        <Input type="number" placeholder="0.00" step="0.01" min="0" value={amount} onChange={e => setAmount(e.target.value)} required />
      </div>

      <div className="space-y-2">
        <Label>Type de revenu</Label>
        <Select value={type} onValueChange={setType}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {INCOME_TYPES.map(t => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label>Date de réception (optionnel)</Label>
        <Input type="date" value={receivedAt} onChange={e => setReceivedAt(e.target.value)} />
      </div>

      <label className="flex items-center gap-3 cursor-pointer">
        <input
          type="checkbox"
          checked={isRecurring}
          onChange={e => setIsRecurring(e.target.checked)}
          className="w-4 h-4 rounded border-border text-primary"
        />
        <span className="text-sm">Revenu récurrent (reporté automatiquement chaque mois)</span>
      </label>

      <div className="flex gap-3 pt-2">
        <Button type="submit" className="flex-1" loading={loading}>Ajouter le revenu</Button>
      </div>
    </form>
  )
}
