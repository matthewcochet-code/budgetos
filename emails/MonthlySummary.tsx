import React from 'react'

interface Props {
  userName: string
  monthLabel: string
  totalIncome: number
  totalExpenses: number
  balance: number
  savingsRate: number
  topCategory: string
  topCategoryAmount: number
  alerts: { title: string; message: string }[]
  appUrl: string
  year: number
  month: number
}

function fmt(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n)
}

export function MonthlySummaryEmail({
  userName, monthLabel, totalIncome, totalExpenses, balance,
  savingsRate, topCategory, topCategoryAmount, alerts, appUrl, year, month
}: Props) {
  const isPositive = balance >= 0

  return (
    <div style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 560, margin: '0 auto', backgroundColor: '#ffffff' }}>
      {/* Header */}
      <div style={{ backgroundColor: '#2563eb', padding: '32px 40px', borderRadius: '12px 12px 0 0' }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: '#ffffff', marginBottom: 4 }}>💰 BudgetOS</div>
        <div style={{ fontSize: 14, color: '#bfdbfe' }}>Résumé mensuel — {monthLabel}</div>
      </div>

      {/* Body */}
      <div style={{ padding: '32px 40px', backgroundColor: '#f8fafc', borderRadius: '0 0 12px 12px', border: '1px solid #e2e8f0', borderTop: 'none' }}>
        <p style={{ fontSize: 15, color: '#374151', marginBottom: 24 }}>
          Bonjour <strong>{userName}</strong>,<br />
          Voici le résumé de votre budget pour <strong>{monthLabel}</strong>.
        </p>

        {/* Métriques */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          {[
            { label: 'Revenus', value: fmt(totalIncome), color: '#059669', bg: '#f0fdf4' },
            { label: 'Dépenses', value: fmt(totalExpenses), color: '#dc2626', bg: '#fef2f2' },
            { label: 'Solde', value: fmt(balance), color: isPositive ? '#059669' : '#dc2626', bg: isPositive ? '#f0fdf4' : '#fef2f2' },
            { label: 'Taux d\'épargne', value: `${savingsRate.toFixed(1)}%`, color: savingsRate >= 20 ? '#059669' : '#d97706', bg: '#fffbeb' },
          ].map(({ label, value, color, bg }) => (
            <div key={label} style={{ backgroundColor: bg, borderRadius: 8, padding: '14px 16px', border: `1px solid ${color}22` }}>
              <div style={{ fontSize: 11, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: 18, fontWeight: 700, color }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Top catégorie */}
        {topCategory && (
          <div style={{ backgroundColor: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '12px 16px', marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: '#1d4ed8', fontWeight: 600 }}>
              📊 Principale dépense : <strong>{topCategory}</strong> — {fmt(topCategoryAmount)}
            </div>
          </div>
        )}

        {/* Alertes */}
        {alerts.length > 0 && (
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#374151', marginBottom: 10 }}>⚠️ Points d'attention</div>
            {alerts.map((alert, i) => (
              <div key={i} style={{ backgroundColor: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 8, padding: '10px 14px', marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 600, color: '#92400e' }}>{alert.title}</div>
                <div style={{ fontSize: 12, color: '#b45309', marginTop: 2 }}>{alert.message}</div>
              </div>
            ))}
          </div>
        )}

        {/* Bilan */}
        <div style={{ backgroundColor: isPositive ? '#f0fdf4' : '#fef2f2', borderRadius: 8, padding: '14px 16px', marginBottom: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 13, color: '#6b7280', marginBottom: 4 }}>Bilan du mois</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: isPositive ? '#059669' : '#dc2626' }}>
            {isPositive ? '✅ Budget maîtrisé' : '⚠️ Budget dépassé'}
          </div>
          <div style={{ fontSize: 12, color: '#6b7280', marginTop: 4 }}>
            {isPositive
              ? `Vous avez économisé ${fmt(balance)} ce mois — bravo !`
              : `Vos dépenses dépassent vos revenus de ${fmt(Math.abs(balance))}.`}
          </div>
        </div>

        {/* CTA */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <a href={`${appUrl}/dashboard`} style={{ display: 'inline-block', backgroundColor: '#2563eb', color: '#ffffff', padding: '12px 28px', borderRadius: 8, textDecoration: 'none', fontWeight: 600, fontSize: 14 }}>
            Voir mon tableau de bord →
          </a>
          <div style={{ marginTop: 10 }}>
            <a href={`${appUrl}/api/export/pdf?year=${year}&month=${month}`} style={{ fontSize: 12, color: '#6b7280', textDecoration: 'underline' }}>
              Télécharger le rapport PDF
            </a>
          </div>
        </div>

        {/* Footer */}
        <div style={{ borderTop: '1px solid #e5e7eb', paddingTop: 16, fontSize: 11, color: '#9ca3af', textAlign: 'center' }}>
          <p>Vous recevez cet email car vous utilisez BudgetOS.</p>
          <p><a href={`${appUrl}/settings`} style={{ color: '#9ca3af' }}>Gérer mes préférences email</a></p>
        </div>
      </div>
    </div>
  )
}
