import React from 'react'

interface Props {
  userName: string
  alertType: 'anomaly' | 'overdraft_risk' | 'savings_drop'
  title: string
  message: string
  amount?: number
  appUrl: string
}

function fmt(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n)
}

const CONFIG = {
  anomaly:       { emoji: '⚠️', color: '#d97706', bg: '#fffbeb', border: '#fcd34d', label: 'Anomalie détectée' },
  overdraft_risk:{ emoji: '🚨', color: '#dc2626', bg: '#fef2f2', border: '#fca5a5', label: 'Risque de découvert' },
  savings_drop:  { emoji: '📉', color: '#2563eb', bg: '#eff6ff', border: '#bfdbfe', label: 'Baisse d\'épargne' },
}

export function AnomalyAlertEmail({ userName, alertType, title, message, amount, appUrl }: Props) {
  const cfg = CONFIG[alertType]
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 500, margin: '0 auto', backgroundColor: '#ffffff' }}>
      <div style={{ backgroundColor: '#2563eb', padding: '24px 32px', borderRadius: '12px 12px 0 0' }}>
        <div style={{ fontSize: 18, fontWeight: 700, color: '#ffffff' }}>💰 BudgetOS</div>
        <div style={{ fontSize: 12, color: '#bfdbfe', marginTop: 2 }}>Alerte financière</div>
      </div>
      <div style={{ padding: '28px 32px', backgroundColor: '#f8fafc', border: '1px solid #e2e8f0', borderTop: 'none', borderRadius: '0 0 12px 12px' }}>
        <p style={{ fontSize: 14, color: '#374151', marginBottom: 20 }}>Bonjour <strong>{userName}</strong>,</p>

        <div style={{ backgroundColor: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 10, padding: '16px 20px', marginBottom: 20 }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: cfg.color, marginBottom: 6 }}>{cfg.emoji} {title}</div>
          <div style={{ fontSize: 13, color: '#374151' }}>{message}</div>
          {amount !== undefined && (
            <div style={{ fontSize: 20, fontWeight: 700, color: cfg.color, marginTop: 10 }}>{fmt(amount)}</div>
          )}
        </div>

        <p style={{ fontSize: 13, color: '#6b7280', marginBottom: 20 }}>
          Consultez votre tableau de bord pour en savoir plus et prendre les mesures appropriées.
        </p>

        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <a href={`${appUrl}/dashboard`} style={{ display: 'inline-block', backgroundColor: '#2563eb', color: '#ffffff', padding: '10px 24px', borderRadius: 8, textDecoration: 'none', fontWeight: 600, fontSize: 13 }}>
            Voir mon budget →
          </a>
        </div>

        <div style={{ fontSize: 11, color: '#9ca3af', textAlign: 'center', borderTop: '1px solid #e5e7eb', paddingTop: 14 }}>
          <a href={`${appUrl}/settings`} style={{ color: '#9ca3af' }}>Gérer mes notifications</a>
        </div>
      </div>
    </div>
  )
}
