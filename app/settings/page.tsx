'use client'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/ui/toaster'
import { User, Bell, Shield, Download, Trash2, CheckCircle2 } from 'lucide-react'
import { useAppStore } from '@/store/app.store'

export default function SettingsPage() {
  const { currentYear, currentMonth } = useAppStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [notifMonthly, setNotifMonthly] = useState(true)
  const [notifAnomaly, setNotifAnomaly] = useState(true)
  const [loading, setLoading] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(false)
  const { toast } = useToast()
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      setEmail(user.email ?? '')
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      if (profile) {
        setName(profile.name ?? '')
        setNotifMonthly(profile.notification_monthly ?? true)
        setNotifAnomaly(profile.notification_anomaly ?? true)
      }
    }
    load()
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error } = await supabase.from('profiles').update({ name, notification_monthly: notifMonthly, notification_anomaly: notifAnomaly }).eq('id', user.id)
    setLoading(false)
    if (error) toast({ title: 'Erreur lors de la sauvegarde', variant: 'destructive' })
    else toast({ title: 'Préférences sauvegardées !', variant: 'success' })
  }

  const handleExportPdf = async () => {
    setPdfLoading(true)
    const res = await fetch(`/api/export/pdf?year=${currentYear}&month=${currentMonth}`)
    if (res.ok) {
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `budget-${currentYear}-${currentMonth.toString().padStart(2,'0')}.pdf`
      a.click()
      URL.revokeObjectURL(url)
      toast({ title: 'PDF téléchargé !', variant: 'success' })
    } else {
      toast({ title: 'Erreur génération PDF', variant: 'destructive' })
    }
    setPdfLoading(false)
  }

  const Toggle = ({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) => (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${checked ? 'bg-primary' : 'bg-gray-200'}`}
    >
      <span className={`inline-block h-4 w-4 transform rounded-full bg-background transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
  )

  return (
    <div className="flex flex-col h-full">
      <Header title="Paramètres" />
      <div className="flex-1 overflow-y-auto p-6 space-y-6 max-w-2xl">

        {/* Profil */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2"><User className="w-4 h-4" /> Mon profil</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-2">
                <Label>Prénom</Label>
                <Input value={name} onChange={e => setName(e.target.value)} placeholder="Votre prénom" />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input value={email} disabled className="opacity-60" />
                <p className="text-xs text-muted-foreground">L'email ne peut pas être modifié ici.</p>
              </div>

              {/* Notifications */}
              <div className="pt-2 space-y-4 border-t border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium flex items-center gap-2"><Bell className="w-4 h-4" /> Résumé mensuel par email</p>
                    <p className="text-xs text-muted-foreground">Recevez un rapport complet le 2 de chaque mois</p>
                  </div>
                  <Toggle checked={notifMonthly} onChange={setNotifMonthly} />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium">Alertes anomalies</p>
                    <p className="text-xs text-muted-foreground">Découvert, dépense inhabituelle, baisse d'épargne</p>
                  </div>
                  <Toggle checked={notifAnomaly} onChange={setNotifAnomaly} />
                </div>
              </div>

              <Button type="submit" loading={loading}><CheckCircle2 className="w-4 h-4 mr-1.5" />Sauvegarder</Button>
            </form>
          </CardContent>
        </Card>

        {/* Export */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2"><Download className="w-4 h-4" /> Exporter mes données</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-secondary rounded-lg">
              <div>
                <p className="text-sm font-medium">Rapport PDF du mois en cours</p>
                <p className="text-xs text-muted-foreground">Résumé complet avec graphiques et détail des transactions</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleExportPdf} loading={pdfLoading}>
                <Download className="w-3.5 h-3.5 mr-1.5" /> PDF
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Sécurité */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2"><Shield className="w-4 h-4" /> Sécurité</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Pour changer votre mot de passe, déconnectez-vous et utilisez "Mot de passe oublié".</p>
          </CardContent>
        </Card>

        {/* Danger zone */}
        <Card className="border-destructive/30">
          <CardHeader className="pb-4">
            <CardTitle className="text-base flex items-center gap-2 text-destructive"><Trash2 className="w-4 h-4" /> Zone de danger</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">La suppression de compte est définitive et irréversible.</p>
            <Button variant="destructive" size="sm" onClick={() => alert('Contactez le support pour supprimer votre compte.')}>
              Supprimer mon compte
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
