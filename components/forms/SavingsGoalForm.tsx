'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useToast } from '@/components/ui/toaster'
import type { SavingsGoal } from '@/types/database'
import { formatCurrency } from '@/lib/utils/currency'

const ICONS = ['🎯', '🏖', '🚗', '🏠', '💻', '✈️', '💍', '👶', '🎓', '🏋️', '🌍', '🎸']
const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6']

export function SavingsGoalForm({ onSuccess }: { onSuccess: () => void }) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [monthlyContribution, setMonthlyContribution] = useState('')
  const [targetDate, setTargetDate] = useState('')
  const [icon, setIcon] = useState('🎯')
  const [color, setColor] = useState('#3b82f6')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !targetAmount) return
    setLoading(true)

    const res = await fetch('/api/savings-goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name, description: description || null,
        target_amount: parseFloat(targetAmount),
        monthly_contribution: monthlyContribution ? parseFloat(monthlyContribution) : null,
        target_date: targetDate ? new Date(targetDate).toISOString() : null,
        icon, color,
      }),
    })

    setLoading(false)
    if (res.ok) onSuccess()
    else toast({ title: 'Erreur lors de la création', variant: 'destructive' })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>Nom de l'objectif *</Label>
        <Input placeholder="Ex: Vacances, Voiture, Apport immo..." value={name} onChange={e => setName(e.target.value)} required />
      </div>

      <div className="space-y-2">
        <Label>Description (optionnel)</Label>
        <Input placeholder="Plus de détails..." value={description} onChange={e => setDescription(e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Objectif (€) *</Label>
          <Input type="number" placeholder="5000" min="1" step="1"
            value={targetAmount} onChange={e => setTargetAmount(e.target.value)} required />
        </div>
        <div className="space-y-2">
          <Label>Contribution/mois (€)</Label>
          <Input type="number" placeholder="200" min="0" step="1"
            value={monthlyContribution} onChange={e => setMonthlyContribution(e.target.value)} />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Date cible (optionnel)</Label>
        <Input type="date" value={targetDate} onChange={e => setTargetDate(e.target.value)} />
      </div>

      <div className="space-y-2">
        <Label>Icône</Label>
        <div className="flex flex-wrap gap-2">
          {ICONS.map(i => (
            <button key={i} type="button" onClick={() => setIcon(i)}
              className={`w-9 h-9 rounded-lg text-lg flex items-center justify-center transition-all ${icon === i ? 'bg-primary/20 ring-2 ring-primary' : 'bg-secondary hover:bg-secondary/80'}`}>
              {i}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <Label>Couleur</Label>
        <div className="flex gap-2">
          {COLORS.map(c => (
            <button key={c} type="button" onClick={() => setColor(c)}
              className={`w-7 h-7 rounded-full transition-all ${color === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : ''}`}
              style={{ background: c }} />
          ))}
        </div>
      </div>

      <Button type="submit" className="w-full" loading={loading}>Créer l'objectif</Button>
    </form>
  )
}

export function ContributeForm({ goal, onSuccess }: { goal: SavingsGoal; onSuccess: () => void }) {
  const [amount, setAmount] = useState('')
  const [notes, setNotes] = useState('')
  const [loading, setLoading] = useState(false)
  const { toast } = useToast()
  const remaining = goal.target_amount - goal.current_amount

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const res = await fetch(`/api/savings-goals/${goal.id}/contribute`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount: parseFloat(amount), notes: notes || null }),
    })

    setLoading(false)
    if (res.ok) onSuccess()
    else toast({ title: 'Erreur', variant: 'destructive' })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="bg-secondary rounded-xl p-4 text-center">
        <p className="text-2xl mb-1">{goal.icon}</p>
        <p className="font-semibold">{goal.name}</p>
        <p className="text-sm text-muted-foreground mt-1">
          {formatCurrency(goal.current_amount)} / {formatCurrency(goal.target_amount)}
        </p>
        <p className="text-xs text-muted-foreground">Reste {formatCurrency(remaining)}</p>
      </div>

      <div className="space-y-2">
        <Label>Montant à épargner (€)</Label>
        <Input type="number" placeholder="0" min="0.01" step="0.01"
          value={amount} onChange={e => setAmount(e.target.value)} required autoFocus />
        {goal.monthly_contribution && (
          <p className="text-xs text-muted-foreground">
            Suggestion : {formatCurrency(goal.monthly_contribution)}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label>Note (optionnel)</Label>
        <Input placeholder="Ex: Virement du 15..." value={notes} onChange={e => setNotes(e.target.value)} />
      </div>

      <Button type="submit" className="w-full" loading={loading} style={{ background: goal.color }}>
        💰 Épargner {amount ? formatCurrency(parseFloat(amount)) : ''}
      </Button>
    </form>
  )
}
