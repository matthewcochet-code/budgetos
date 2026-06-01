'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toaster'
import { formatCurrency } from '@/lib/utils/currency'
import type { FixedCharge } from '@/types/database'
import { format } from 'date-fns'

interface Props { charge: FixedCharge; onSuccess: () => void }

export function FixedChargeVersionForm({ charge, onSuccess }: Props) {
  const firstOfNextMonth = new Date()
  firstOfNextMonth.setDate(1)
  firstOfNextMonth.setMonth(firstOfNextMonth.getMonth() + 1)

  const [newAmount, setNewAmount] = useState(charge.current_amount.toString())
  const [effectiveFrom, setEffectiveFrom] = useState(format(firstOfNextMonth, 'yyyy-MM-dd'))
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const res = await fetch(`/api/fixed-charges/${charge.id}/versions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: parseFloat(newAmount),
        effective_from: new Date(effectiveFrom).toISOString(),
        reason: reason || null,
      }),
    })

    setLoading(false)
    if (res.ok) onSuccess()
    else toast({ title: 'Erreur lors de la mise à jour', variant: 'destructive' })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-secondary rounded-lg p-3 text-sm">
        <p className="text-muted-foreground">Montant actuel</p>
        <p className="font-bold text-lg">{formatCurrency(charge.current_amount)}/mois</p>
      </div>

      <div className="space-y-2">
        <Label>Nouveau montant (€)</Label>
        <Input type="number" step="0.01" min="0" value={newAmount}
          onChange={e => setNewAmount(e.target.value)} required />
      </div>

      <div className="space-y-2">
        <Label>Date d'entrée en vigueur</Label>
        <Input type="date" value={effectiveFrom} onChange={e => setEffectiveFrom(e.target.value)} required />
        <p className="text-xs text-muted-foreground">Recommandé : le 1er du mois prochain</p>
      </div>

      <div className="space-y-2">
        <Label>Raison du changement (optionnel)</Label>
        <Input placeholder="Ex: Augmentation tarifaire, nouveau contrat..."
          value={reason} onChange={e => setReason(e.target.value)} />
      </div>

      <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
        ⚠️ L'ancien montant sera conservé dans l'historique. Cette action est non destructive.
      </div>

      <Button type="submit" className="w-full" loading={loading}>Enregistrer le nouveau montant</Button>
    </form>
  )
}
