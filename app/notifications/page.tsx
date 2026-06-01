'use client'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Header } from '@/components/layout/Header'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Bell, AlertTriangle, TrendingDown, Info, Target, Upload, CheckCircle2, BellOff } from 'lucide-react'
import { useToast } from '@/components/ui/toaster'
import { formatDate } from '@/lib/utils/date'

const TYPE_CONFIG: Record<string, { icon: any; color: string; bg: string; label: string }> = {
  anomaly:              { icon: AlertTriangle, color: 'text-yellow-600', bg: 'bg-yellow-50', label: 'Anomalie' },
  overdraft_risk:       { icon: TrendingDown, color: 'text-red-600',    bg: 'bg-red-50',    label: 'Découvert' },
  savings_drop:         { icon: Info,         color: 'text-blue-600',   bg: 'bg-blue-50',   label: 'Épargne' },
  goal_reached:         { icon: Target,       color: 'text-green-600',  bg: 'bg-green-50',  label: 'Objectif' },
  import_complete:      { icon: Upload,       color: 'text-purple-600', bg: 'bg-purple-50', label: 'Import' },
  monthly_summary:      { icon: CheckCircle2, color: 'text-blue-600',   bg: 'bg-blue-50',   label: 'Résumé' },
  savings_recommendation:{ icon: Info,        color: 'text-green-600',  bg: 'bg-green-50',  label: 'Conseil' },
  period_closing:       { icon: Bell,         color: 'text-orange-600', bg: 'bg-orange-50', label: 'Période' },
  fixed_charge_changed: { icon: Info,         color: 'text-blue-600',   bg: 'bg-blue-50',   label: 'Charge' },
  info:                 { icon: Info,         color: 'text-blue-600',   bg: 'bg-blue-50',   label: 'Info' },
}

export default function NotificationsPage() {
  const queryClient = useQueryClient()
  const { toast } = useToast()

  const { data: notifications = [], isLoading } = useQuery<any[]>({
    queryKey: ['notifications'],
    queryFn: async () => {
      const res = await fetch('/api/notifications')
      if (!res.ok) throw new Error()
      return res.json()
    },
  })

  const markAllMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'mark_all_read' }) })
      if (!res.ok) throw new Error()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
      toast({ title: 'Toutes les notifications lues', variant: 'success' })
    },
  })

  const markOneMutation = useMutation({
    mutationFn: async (id: string) => {
      await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'mark_read', id }) })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] })
    },
  })

  const unread = notifications.filter(n => !n.is_read).length

  return (
    <div className="flex flex-col h-full">
      <Header title="Notifications" />
      <div className="flex-1 overflow-y-auto p-6 max-w-3xl">
        <Card>
          <CardHeader className="flex-row items-center justify-between pb-4">
            <CardTitle className="text-base flex items-center gap-2">
              <Bell className="w-4 h-4" />
              Notifications
              {unread > 0 && <Badge variant="destructive" className="text-[10px]">{unread} non lue{unread > 1 ? 's' : ''}</Badge>}
            </CardTitle>
            {unread > 0 && (
              <Button variant="outline" size="sm" onClick={() => markAllMutation.mutate()}>
                Tout marquer comme lu
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-16" />)}</div>
            ) : notifications.length === 0 ? (
              <div className="text-center py-12">
                <BellOff className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">Aucune notification</p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map((notif: any) => {
                  const cfg = TYPE_CONFIG[notif.type] ?? TYPE_CONFIG.info
                  const Icon = cfg.icon
                  return (
                    <div
                      key={notif.id}
                      className={`flex items-start gap-3 py-4 cursor-pointer transition-colors ${!notif.is_read ? 'bg-blue-50/30' : ''}`}
                      onClick={() => !notif.is_read && markOneMutation.mutate(notif.id)}
                    >
                      <div className={`w-9 h-9 rounded-lg ${cfg.bg} flex items-center justify-center shrink-0`}>
                        <Icon className={`w-4 h-4 ${cfg.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className={`text-sm font-semibold ${!notif.is_read ? 'text-foreground' : 'text-muted-foreground'}`}>{notif.title}</p>
                          <Badge variant="secondary" className="text-[10px] py-0">{cfg.label}</Badge>
                          {!notif.is_read && <div className="w-1.5 h-1.5 rounded-full bg-primary ml-auto shrink-0" />}
                        </div>
                        <p className="text-xs text-muted-foreground">{notif.message}</p>
                        <p className="text-[10px] text-muted-foreground/60 mt-1">{formatDate(notif.created_at)}</p>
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
  )
}
