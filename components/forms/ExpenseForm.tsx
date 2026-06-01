'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CategorySelector } from '@/components/forms/CategorySelector'
import { useToast } from '@/components/ui/toaster'
import { format } from 'date-fns'

interface Props {
  year: number
  month: number
  onSuccess: () => void
}

export function ExpenseForm({ year, month, onSuccess }: Props) {
  const today = format(new Date(), 'yyyy-MM-dd')
  const [name, setName]         = useState('')
  const [amount, setAmount]     = useState('')
  const [category, setCategory] = useState('Autre')
  const [date, setDate]         = useState(today)
  const [notes, setNotes]       = useState('')
  const [loading, setLoading]   = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !amount || isNaN(parseFloat(amount))) {
      toast({ title: 'Remplissez tous les champs obligatoires', variant: 'destructive' })
      return
    }
    setLoading(true)

    const res = await fetch('/api/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        amount: parseFloat(amount),
        category,
        date: new Date(date).toISOString(),
        notes: notes || null,
        year,
        month,
      }),
    })

    setLoading(false)
    if (res.ok) {
      onSuccess()
    } else {
      toast({ title: "Erreur lors de l'ajout", variant: 'destructive' })
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Nom de la dépense *</Label>
        <Input
          placeholder="Ex: Courses Carrefour"
          value={name}
          onChange={e => setName(e.target.value)}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Montant (€) *</Label>
          <Input
            type="number"
            placeholder="0.00"
            step="0.01"
            min="0"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            required
          />
        </div>
        <div className="space-y-2">
          <Label>Date *</Label>
          <Input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            required
          />
        </div>
      </div>

      {/* Catégorie via CategorySelector */}
      <div className="space-y-2">
        <Label>Catégorie</Label>
        <CategorySelector
          value={category}
          onChange={setCategory}
        />
      </div>

      <div className="space-y-2">
        <Label>Notes (optionnel)</Label>
        <Input
          placeholder="Remarques..."
          value={notes}
          onChange={e => setNotes(e.target.value)}
        />
      </div>

      <Button type="submit" className="w-full" loading={loading}>
        Ajouter la dépense
      </Button>
    </form>
  )
}
