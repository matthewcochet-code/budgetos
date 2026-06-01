'use client'
import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Header } from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toaster'
import { formatCurrency } from '@/lib/utils/currency'
import { Plus, Trash2, TrendingUp, TrendingDown, Landmark, Edit2 } from 'lucide-react'
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts'

const ASSET_TYPES = [
  { value: 'immobilier',    label: '🏠 Immobilier',        color: '#f59e0b' },
  { value: 'actions',       label: '📈 Actions / ETF',     color: '#3b82f6' },
  { value: 'crypto',        label: '₿ Crypto',             color: '#f97316' },
  { value: 'livret',        label: '🏦 Livrets / Épargne', color: '#10b981' },
  { value: 'assurance_vie', label: '🛡️ Assurance-vie',     color: '#8b5cf6' },
  { value: 'autre',         label: '➕ Autre',              color: '#94a3b8' },
]

function getTypeConfig(type: string) {
  return ASSET_TYPES.find(t => t.value === type) ?? ASSET_TYPES[ASSET_TYPES.length - 1]
}

// ── Formulaire avec <select> HTML natif (évite le bug z-index dans Dialog) ──
function AssetForm({ onSuccess, initialData }: { onSuccess: () => void; initialData?: any }) {
  const [type, setType]           = useState(initialData?.type ?? 'livret')
  const [name, setName]           = useState(initialData?.name ?? '')
  const [symbol, setSymbol]       = useState(initialData?.symbol ?? '')
  const [quantity, setQuantity]   = useState(initialData?.quantity?.toString() ?? '')
  const [buyPrice, setBuyPrice]   = useState(initialData?.buy_price?.toString() ?? '')
  const [currentValue, setCurrentValue] = useState(initialData?.current_value?.toString() ?? '')
  const [notes, setNotes]         = useState(initialData?.notes ?? '')
  const [loading, setLoading]     = useState(false)
  const { toast }                 = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !currentValue) return
    setLoading(true)
    const url    = initialData ? '/api/patrimoine/' + initialData.id : '/api/patrimoine'
    const method = initialData ? 'PATCH' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type, name,
        symbol:        symbol || null,
        quantity:      quantity ? parseFloat(quantity) : null,
        buy_price:     buyPrice ? parseFloat(buyPrice) : null,
        current_value: parseFloat(currentValue),
        notes:         notes || null,
      }),
    })
    setLoading(false)
    if (res.ok) onSuccess()
    else toast({ title: 'Erreur lors de la sauvegarde', variant: 'destructive' })
  }

  const isCrypto = type === 'crypto'
  const isStocks = type === 'actions'

  return (
    <form onSubmit={handleSubmit} className="space-y-4">

      {/* ← select HTML natif : aucun problème de z-index */}
      <div className="space-y-2">
        <Label htmlFor="asset-type">Type d'actif *</Label>
        <select
          id="asset-type"
          value={type}
          onChange={e => setType(e.target.value)}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        >
          {ASSET_TYPES.map(t => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="asset-name">Nom *</Label>
        <Input
          id="asset-name"
          placeholder={
            isCrypto ? 'Ex: Bitcoin' :
            isStocks ? 'Ex: Apple Inc.' :
            'Ex: Appartement Paris 11e'
          }
          value={name}
          onChange={e => setName(e.target.value)}
          required
        />
      </div>

      {(isCrypto || isStocks) && (
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label>Symbole / Ticker</Label>
            <Input
              placeholder={isCrypto ? 'BTC, ETH...' : 'AAPL, MSFT...'}
              value={symbol}
              onChange={e => setSymbol(e.target.value.toUpperCase())}
            />
          </div>
          <div className="space-y-2">
            <Label>Quantité</Label>
            <Input
              type="number" step="any" min="0" placeholder="0"
              value={quantity}
              onChange={e => setQuantity(e.target.value)}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label>Valeur actuelle (€) *</Label>
          <Input
            type="number" step="0.01" min="0" placeholder="0.00"
            value={currentValue}
            onChange={e => setCurrentValue(e.target.value)}
            required
          />
        </div>
        {(isCrypto || isStocks) && (
          <div className="space-y-2">
            <Label>Prix d'achat moyen (€)</Label>
            <Input
              type="number" step="0.01" min="0" placeholder="0.00"
              value={buyPrice}
              onChange={e => setBuyPrice(e.target.value)}
            />
          </div>
        )}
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
        {initialData ? 'Mettre à jour' : "Ajouter l'actif"}
      </Button>
    </form>
  )
}

// ── Page principale ──────────────────────────────────────────────────────────
export default function PatrimoinePage() {
  const [addOpen, setAddOpen]     = useState(false)
  const [editAsset, setEditAsset] = useState<any>(null)
  const queryClient               = useQueryClient()
  const { toast }                 = useToast()

  const { data: assets = [], isLoading } = useQuery<any[]>({
    queryKey: ['assets'],
    queryFn: async () => {
      const res = await fetch('/api/patrimoine')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch('/api/patrimoine/' + id, { method: 'DELETE' })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assets'] })
      toast({ title: 'Actif supprimé', variant: 'success' })
    },
  })

  const totalNetWorth  = assets.reduce((s, a) => s + Number(a.current_value), 0)

  const byType = ASSET_TYPES.map(t => ({
    name:  t.label,
    value: assets.filter(a => a.type === t.value).reduce((s, a) => s + Number(a.current_value), 0),
    color: t.color,
    type:  t.value,
  })).filter(t => t.value > 0)

  const totalBuyPrice = assets
    .filter(a => a.buy_price && a.quantity)
    .reduce((s, a) => s + Number(a.buy_price) * Number(a.quantity), 0)
  const totalPnL    = totalBuyPrice > 0 ? totalNetWorth - totalBuyPrice : null
  const totalPnLPct = totalBuyPrice > 0 && totalPnL !== null
    ? ((totalPnL / totalBuyPrice) * 100)
    : null

  return (
    <div className="flex flex-col h-full">
      <Header title="Patrimoine" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* Résumé */}
        <div className="grid grid-cols-4 gap-4">
          <Card className="p-5 col-span-2 bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
            <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5" /> Patrimoine total
            </p>
            <p className="text-3xl font-bold text-primary">{formatCurrency(totalNetWorth)}</p>
            {totalPnL !== null && (
              <div className={'flex items-center gap-1.5 mt-2 text-sm font-medium ' +
                (totalPnL >= 0 ? 'text-income' : 'text-expense')}>
                {totalPnL >= 0
                  ? <TrendingUp className="w-4 h-4" />
                  : <TrendingDown className="w-4 h-4" />}
                {totalPnL >= 0 ? '+' : ''}{formatCurrency(totalPnL)}
                {totalPnLPct !== null && ` (${totalPnLPct.toFixed(1)}%)`}
                <span className="text-xs font-normal text-muted-foreground ml-1">
                  vs prix d'achat
                </span>
              </div>
            )}
          </Card>
          <Card className="p-5">
            <p className="text-xs text-muted-foreground mb-1">Actifs</p>
            <p className="text-2xl font-bold">{assets.length}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {byType.length} catégorie{byType.length > 1 ? 's' : ''}
            </p>
          </Card>
          <Card className="p-5">
            <p className="text-xs text-muted-foreground mb-1">Principale poche</p>
            <p className="text-sm font-bold truncate">
              {byType.sort((a, b) => b.value - a.value)[0]?.name ?? '—'}
            </p>
            {byType[0] && totalNetWorth > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                {Math.round((byType[0].value / totalNetWorth) * 100)}% du total
              </p>
            )}
          </Card>
        </div>

        <div className="grid grid-cols-3 gap-6">
          {/* Répartition */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Répartition</CardTitle>
            </CardHeader>
            <CardContent>
              {byType.length === 0 ? (
                <div className="flex items-center justify-center h-40 text-sm text-muted-foreground">
                  Aucun actif
                </div>
              ) : (
                <>
                  <ResponsiveContainer width="100%" height={160}>
                    <PieChart>
                      <Pie
                        data={byType}
                        cx="50%" cy="50%"
                        innerRadius={45} outerRadius={70}
                        paddingAngle={2} dataKey="value"
                      >
                        {byType.map((entry, i) => (
                          <Cell key={i} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="space-y-1.5 mt-2">
                    {byType.map(t => (
                      <div key={t.type} className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ background: t.color }} />
                          <span className="text-muted-foreground">{t.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">
                            {totalNetWorth > 0 ? Math.round((t.value / totalNetWorth) * 100) : 0}%
                          </span>
                          <span className="font-medium">{formatCurrency(t.value)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Liste des actifs */}
          <Card className="col-span-2">
            <CardHeader className="flex-row items-center justify-between pb-4">
              <CardTitle className="text-base">Mes actifs</CardTitle>
              <Button size="sm" onClick={() => setAddOpen(true)}>
                <Plus className="w-4 h-4 mr-1.5" /> Ajouter
              </Button>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {[0,1,2].map(i => <Skeleton key={i} className="h-16" />)}
                </div>
              ) : assets.length === 0 ? (
                <div className="text-center py-12">
                  <Landmark className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground mb-4">
                    Ajoutez vos actifs pour suivre votre patrimoine
                  </p>
                  <Button onClick={() => setAddOpen(true)}>
                    <Plus className="w-4 h-4 mr-1.5" /> Ajouter mon premier actif
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {assets.map((asset: any) => {
                    const cfg  = getTypeConfig(asset.type)
                    const hasPnL = asset.buy_price && asset.quantity
                    const pnl    = hasPnL
                      ? Number(asset.current_value) - Number(asset.buy_price) * Number(asset.quantity)
                      : null
                    return (
                      <div key={asset.id} className="flex items-center justify-between py-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-lg"
                            style={{ background: cfg.color + '20' }}
                          >
                            {cfg.label.split(' ')[0]}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-medium">{asset.name}</p>
                              {asset.symbol && (
                                <Badge variant="secondary" className="text-[10px] py-0">
                                  {asset.symbol}
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-xs text-muted-foreground">
                                {cfg.label.substring(2)}
                              </span>
                              {asset.quantity && (
                                <span className="text-xs text-muted-foreground">
                                  · {asset.quantity} unité{Number(asset.quantity) > 1 ? 's' : ''}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-sm font-bold">
                              {formatCurrency(Number(asset.current_value))}
                            </p>
                            {pnl !== null && (
                              <p className={'text-xs font-medium ' +
                                (pnl >= 0 ? 'text-income' : 'text-expense')}>
                                {pnl >= 0 ? '+' : ''}{formatCurrency(pnl)}
                              </p>
                            )}
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost" size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-primary"
                              onClick={() => setEditAsset(asset)}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost" size="icon"
                              className="h-7 w-7 text-muted-foreground hover:text-destructive"
                              onClick={() => {
                                if (confirm('Supprimer cet actif ?')) {
                                  deleteMutation.mutate(asset.id)
                                }
                              }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Ajouter un actif</DialogTitle></DialogHeader>
          <AssetForm onSuccess={() => {
            setAddOpen(false)
            queryClient.invalidateQueries({ queryKey: ['assets'] })
            toast({ title: 'Actif ajouté !', variant: 'success' })
          }} />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editAsset} onOpenChange={o => !o && setEditAsset(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Modifier — {editAsset?.name}</DialogTitle>
          </DialogHeader>
          {editAsset && (
            <AssetForm
              initialData={editAsset}
              onSuccess={() => {
                setEditAsset(null)
                queryClient.invalidateQueries({ queryKey: ['assets'] })
                toast({ title: 'Actif mis à jour !', variant: 'success' })
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
