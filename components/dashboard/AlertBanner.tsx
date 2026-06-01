'use client'
import { AlertTriangle, TrendingDown, Info } from 'lucide-react'
import type { Alert } from '@/types/database'

export function AlertBanner({ alerts }: { alerts: Alert[] }) {
  if (!alerts?.length) return null
  const alert = alerts[0]

  const config = {
    anomaly: { bg: 'bg-yellow-50 border-yellow-200', icon: AlertTriangle, iconColor: 'text-yellow-600', textColor: 'text-yellow-800' },
    overdraft_risk: { bg: 'bg-red-50 border-red-200', icon: TrendingDown, iconColor: 'text-red-600', textColor: 'text-red-800' },
    savings_drop: { bg: 'bg-blue-50 border-blue-200', icon: Info, iconColor: 'text-blue-600', textColor: 'text-blue-800' },
    info: { bg: 'bg-blue-50 border-blue-200', icon: Info, iconColor: 'text-blue-600', textColor: 'text-blue-800' },
  }[alert.type]

  const Icon = config.icon

  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border ${config.bg}`}>
      <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${config.iconColor}`} />
      <div>
        <p className={`text-sm font-semibold ${config.textColor}`}>{alert.title}</p>
        <p className={`text-sm ${config.textColor} opacity-80`}>{alert.message}</p>
      </div>
      {alerts.length > 1 && (
        <span className={`ml-auto text-xs ${config.textColor} shrink-0`}>+{alerts.length - 1} alertes</span>
      )}
    </div>
  )
}
