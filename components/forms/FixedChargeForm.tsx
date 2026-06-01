'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toaster'

interface Props { onSuccess: () => void }

export function FixedChargeForm({ onSuccess }: Props) {
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [dayOfMonth, setDayOfMonth] = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !amount) return
    setLoading(true)

    const res = await fetch('/api/fixed-charges', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name, current_amount: parseFloat(amount),
        day_of_month: dayOfMonth ? parseInt(dayOfMonth) : null,
      }),
    })

    setLoading(false)
    if (res.ok) onSuccess()
    else toast({ title: 'Erreur lors de l\'ajout', variant: 'destructive' })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Nom de la charge *</Label>
        <Input placeholder="Ex: Loyer, Netflix, EDF..." value={name} onChange={e => setName(e.target.value)} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Montant mensuel (€) *</Label>
          <Input type="number" placeholder="0.00" step="0.01" min="0"
            value={amount} onChange={e => setAmount(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label>Jour de prélèvement</Label>
          <Input type="number" placeholder="Ex: 1, 5, 15..." min="1" max="31"
            value={dayOfMonth} onChange={e => setDayOfMonth(e.target.value)} />
        </div>
      </div>
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
        💡 Ce montant sera automatiquement ajouté à vos dépenses chaque mois.
        Pour changer le montant plus tard, utilisez le bouton "Modifier" pour conserver l'historique.
      </div>
      <Button type="submit" className="w-full" loading={loading}>Ajouter la charge fixe</Button>
    </form>
  )
}
