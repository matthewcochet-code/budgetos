import React from 'react'
import { Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'

const MONTHS_FR = ['Jan','Fév','Mar','Avr','Mai','Jun','Jul','Aoû','Sep','Oct','Nov','Déc']

const styles = StyleSheet.create({
  page:        { padding: 40, fontFamily: 'Helvetica', fontSize: 10, color: '#1a1a1a', backgroundColor: '#ffffff' },
  header:      { marginBottom: 24, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: '#e5e7eb', borderBottomStyle: 'solid' },
  logo:        { fontSize: 18, fontFamily: 'Helvetica-Bold', color: '#2563eb', marginBottom: 4 },
  subtitle:    { fontSize: 12, color: '#6b7280' },
  section:     { marginBottom: 20 },
  sectionTitle:{ fontSize: 11, fontFamily: 'Helvetica-Bold', color: '#111827', marginBottom: 8, paddingBottom: 4, borderBottomWidth: 0.5, borderBottomColor: '#e5e7eb', borderBottomStyle: 'solid' },
  summaryRow:  { flexDirection: 'row', gap: 10, marginBottom: 16 },
  card:        { flex: 1, backgroundColor: '#f8fafc', borderWidth: 0.5, borderColor: '#e2e8f0', borderStyle: 'solid', borderRadius: 5, padding: 10 },
  cardLabel:   { fontSize: 8, color: '#94a3b8', marginBottom: 3, textTransform: 'uppercase' },
  cardValue:   { fontSize: 15, fontFamily: 'Helvetica-Bold' },
  cardSub:     { fontSize: 8, color: '#94a3b8', marginTop: 2 },
  row:         { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: '#f3f4f6', borderBottomStyle: 'solid' },
  label:       { color: '#374151', flex: 1 },
  value:       { fontFamily: 'Helvetica-Bold', minWidth: 70, textAlign: 'right' },
  green:       { fontFamily: 'Helvetica-Bold', color: '#059669', minWidth: 70, textAlign: 'right' },
  red:         { fontFamily: 'Helvetica-Bold', color: '#dc2626', minWidth: 70, textAlign: 'right' },
  orange:      { fontFamily: 'Helvetica-Bold', color: '#d97706', minWidth: 70, textAlign: 'right' },
  // Bar chart
  barRow:      { flexDirection: 'row', alignItems: 'center', marginBottom: 5 },
  barLabel:    { width: 28, fontSize: 8, color: '#6b7280' },
  barContainer:{ flex: 1, flexDirection: 'row', gap: 2 },
  barIncome:   { height: 8, backgroundColor: '#10b981', borderRadius: 2 },
  barExpense:  { height: 8, backgroundColor: '#ef4444', borderRadius: 2 },
  barValue:    { width: 55, fontSize: 8, color: '#374151', textAlign: 'right' },
  // Category bar
  catRow:      { flexDirection: 'row', alignItems: 'center', paddingVertical: 3 },
  catName:     { width: 90, color: '#374151', fontSize: 9 },
  catBg:       { flex: 1, backgroundColor: '#f3f4f6', height: 5, borderRadius: 2, marginHorizontal: 6 },
  catFill:     { backgroundColor: '#3b82f6', height: 5, borderRadius: 2 },
  catAmt:      { width: 65, textAlign: 'right', fontFamily: 'Helvetica-Bold', fontSize: 9 },
  footer:      { position: 'absolute', bottom: 28, left: 40, right: 40, textAlign: 'center', fontSize: 8, color: '#9ca3af', borderTopWidth: 0.5, borderTopColor: '#e5e7eb', borderTopStyle: 'solid', paddingTop: 6 },
  compRow:     { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 4, borderBottomWidth: 0.5, borderBottomColor: '#f3f4f6', borderBottomStyle: 'solid' },
  badge:       { paddingHorizontal: 5, paddingVertical: 1.5, borderRadius: 3 },
  badgeGreen:  { backgroundColor: '#d1fae5' },
  badgeRed:    { backgroundColor: '#fee2e2' },
  badgeText:   { fontSize: 8, fontFamily: 'Helvetica-Bold' },
})

function fmt(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)
}

function pct(n: number | null) {
  if (n === null) return '—'
  return `${n >= 0 ? '+' : ''}${n}%`
}

interface MonthData {
  month: number; income: number; expenses: number; balance: number; savings_rate: number
}

interface AnnualData {
  year: number; months: MonthData[]; totalIncome: number; totalExpenses: number
  totalBalance: number; savingsRate: number; avgMonthlyExpenses: number
  bestMonth: MonthData | null; worstMonth: MonthData | null
  topCategories: { name: string; total: number }[]
  activeMonthsCount: number
}

interface Props {
  current: AnnualData
  previous: AnnualData
  comparison: { income: number; expenses: number; balance: number; incomePct: number | null; expensesPct: number | null }
  year: number
  prevYear: number
  userName: string
}

export function AnnualReportPdf({ current, previous, comparison, year, prevYear, userName }: Props) {
  const maxIncome   = Math.max(...current.months.map(m => m.income), 1)
  const maxExpenses = Math.max(...current.months.map(m => m.expenses), 1)
  const maxBar      = Math.max(maxIncome, maxExpenses)
  const BAR_WIDTH   = 140

  const maxCat = current.topCategories[0]?.total ?? 1

  return (
    <Document title={`Rapport annuel ${year} — BudgetOS`} author="BudgetOS">
      <Page size="A4" style={styles.page}>

        {/* En-tête */}
        <View style={styles.header}>
          <Text style={styles.logo}>BudgetOS</Text>
          <Text style={styles.subtitle}>Rapport annuel {year}</Text>
          <Text style={{ fontSize: 9, color: '#9ca3af', marginTop: 2 }}>{userName}</Text>
        </View>

        {/* Métriques clés */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Bilan {year}</Text>
          <View style={styles.summaryRow}>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Revenus totaux</Text>
              <Text style={[styles.cardValue, { color: '#059669' }]}>{fmt(current.totalIncome)}</Text>
              <Text style={styles.cardSub}>{current.activeMonthsCount} mois actifs</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Dépenses totales</Text>
              <Text style={[styles.cardValue, { color: '#dc2626' }]}>{fmt(current.totalExpenses)}</Text>
              <Text style={styles.cardSub}>moy. {fmt(current.avgMonthlyExpenses)}/mois</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardLabel}>Solde net</Text>
              <Text style={[styles.cardValue, { color: current.totalBalance >= 0 ? '#059669' : '#dc2626' }]}>
                {fmt(current.totalBalance)}
              </Text>
              <Text style={styles.cardSub}>taux d'épargne {current.savingsRate}%</Text>
            </View>
          </View>
        </View>

        {/* Graphique mensuel */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Évolution mensuelle</Text>
          {current.months.map(m => (
            <View key={m.month} style={styles.barRow}>
              <Text style={styles.barLabel}>{MONTHS_FR[m.month - 1]}</Text>
              <View style={styles.barContainer}>
                <View style={{ width: `${(m.income / maxBar) * BAR_WIDTH}pt` as any }}>
                  <View style={[styles.barIncome, { width: '100%' }]} />
                </View>
                <View style={{ width: `${(m.expenses / maxBar) * BAR_WIDTH}pt` as any }}>
                  <View style={[styles.barExpense, { width: '100%' }]} />
                </View>
              </View>
              <Text style={styles.barValue}>
                {m.income > 0 || m.expenses > 0 ? `${m.balance >= 0 ? '+' : ''}${fmt(m.balance)}` : '—'}
              </Text>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 10, height: 6, backgroundColor: '#10b981', borderRadius: 1 }} />
              <Text style={{ fontSize: 8, color: '#6b7280' }}>Revenus</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <View style={{ width: 10, height: 6, backgroundColor: '#ef4444', borderRadius: 1 }} />
              <Text style={{ fontSize: 8, color: '#6b7280' }}>Dépenses</Text>
            </View>
          </View>
        </View>

        {/* Top catégories */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Postes de dépenses</Text>
          {current.topCategories.map(cat => (
            <View key={cat.name} style={styles.catRow}>
              <Text style={styles.catName}>{cat.name}</Text>
              <View style={styles.catBg}>
                <View style={[styles.catFill, { width: `${(cat.total / maxCat) * 100}%` as any }]} />
              </View>
              <Text style={styles.catAmt}>{fmt(cat.total)}</Text>
            </View>
          ))}
        </View>

        {/* Footer */}
        <Text style={styles.footer}>
          BudgetOS — Rapport annuel {year} — Généré le {new Date().toLocaleDateString('fr-FR')}
        </Text>
      </Page>

      {/* Page 2 : Comparaison N-1 + détail mensuel */}
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <Text style={styles.logo}>BudgetOS</Text>
          <Text style={styles.subtitle}>Comparaison {year} vs {prevYear}</Text>
        </View>

        {/* Comparaison */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Variation annuelle</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Revenus {year}</Text>
            <Text style={styles.green}>{fmt(current.totalIncome)}</Text>
            <Text style={[styles.value, { color: '#6b7280', width: 50 }]}>{pct(comparison.incomePct)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Revenus {prevYear}</Text>
            <Text style={styles.value}>{fmt(previous.totalIncome)}</Text>
            <Text style={[styles.value, { width: 50 }]}> </Text>
          </View>
          <View style={[styles.row, { marginTop: 6 }]}>
            <Text style={styles.label}>Dépenses {year}</Text>
            <Text style={styles.red}>{fmt(current.totalExpenses)}</Text>
            <Text style={[styles.value, { color: comparison.expensesPct !== null && comparison.expensesPct > 0 ? '#dc2626' : '#059669', width: 50 }]}>
              {pct(comparison.expensesPct)}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Dépenses {prevYear}</Text>
            <Text style={styles.value}>{fmt(previous.totalExpenses)}</Text>
            <Text style={[styles.value, { width: 50 }]}> </Text>
          </View>
        </View>

        {/* Meilleur / Pire mois */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Performances</Text>
          {current.bestMonth && (
            <View style={styles.row}>
              <Text style={styles.label}>🏆 Meilleur mois</Text>
              <Text style={styles.label}>{MONTHS_FR[current.bestMonth.month - 1]}</Text>
              <Text style={styles.green}>{fmt(current.bestMonth.balance)}</Text>
            </View>
          )}
          {current.worstMonth && current.worstMonth.month !== current.bestMonth?.month && (
            <View style={styles.row}>
              <Text style={styles.label}>⚠️ Mois le plus difficile</Text>
              <Text style={styles.label}>{MONTHS_FR[current.worstMonth.month - 1]}</Text>
              <Text style={current.worstMonth.balance >= 0 ? styles.green : styles.red}>{fmt(current.worstMonth.balance)}</Text>
            </View>
          )}
        </View>

        {/* Détail mois par mois */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Détail mensuel {year}</Text>
          <View style={[styles.row, { paddingVertical: 6 }]}>
            <Text style={[styles.label, { fontFamily: 'Helvetica-Bold', color: '#6b7280' }]}>Mois</Text>
            <Text style={[styles.value, { color: '#6b7280' }]}>Revenus</Text>
            <Text style={[styles.value, { color: '#6b7280' }]}>Dépenses</Text>
            <Text style={[styles.value, { color: '#6b7280' }]}>Solde</Text>
          </View>
          {current.months.map(m => (
            <View key={m.month} style={styles.row}>
              <Text style={styles.label}>{MONTHS_FR[m.month - 1]}</Text>
              <Text style={m.income > 0 ? styles.green : [styles.value, { color: '#9ca3af' } as any]}>{m.income > 0 ? fmt(m.income) : '—'}</Text>
              <Text style={m.expenses > 0 ? styles.red : [styles.value, { color: '#9ca3af' } as any]}>{m.expenses > 0 ? fmt(m.expenses) : '—'}</Text>
              <Text style={m.balance >= 0 ? styles.green : styles.red}>{(m.income > 0 || m.expenses > 0) ? fmt(m.balance) : '—'}</Text>
            </View>
          ))}
          <View style={[styles.row, { paddingTop: 8 }]}>
            <Text style={[styles.label, { fontFamily: 'Helvetica-Bold' }]}>TOTAL</Text>
            <Text style={styles.green}>{fmt(current.totalIncome)}</Text>
            <Text style={styles.red}>{fmt(current.totalExpenses)}</Text>
            <Text style={current.totalBalance >= 0 ? styles.green : styles.red}>{fmt(current.totalBalance)}</Text>
          </View>
        </View>

        <Text style={styles.footer}>
          BudgetOS — Rapport annuel {year} — Généré le {new Date().toLocaleDateString('fr-FR')}
        </Text>
      </Page>
    </Document>
  )
}
