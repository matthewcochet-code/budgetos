import React from 'react'
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer'

const styles = StyleSheet.create({
  page:       { padding: 40, fontFamily: 'Helvetica', fontSize: 10, color: '#1a1a1a', backgroundColor: '#ffffff' },
  header:     { marginBottom: 28, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: '#e5e7eb', borderBottomStyle: 'solid' },
  logo:       { fontSize: 18, fontFamily: 'Helvetica-Bold', color: '#2563eb', marginBottom: 4 },
  subtitle:   { fontSize: 11, color: '#6b7280' },
  name:       { fontSize: 10, color: '#9ca3af', marginTop: 2 },
  section:    { marginBottom: 22 },
  sectionTitle:{ fontSize: 12, fontFamily: 'Helvetica-Bold', color: '#111827', marginBottom: 10, paddingBottom: 4, borderBottomWidth: 0.5, borderBottomColor: '#e5e7eb', borderBottomStyle: 'solid' },
  row:        { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderBottomWidth: 0.5, borderBottomColor: '#f3f4f6', borderBottomStyle: 'solid' },
  label:      { color: '#374151', flex: 1 },
  value:      { fontFamily: 'Helvetica-Bold', minWidth: 80, textAlign: 'right' },
  greenValue: { fontFamily: 'Helvetica-Bold', color: '#059669', minWidth: 80, textAlign: 'right' },
  redValue:   { fontFamily: 'Helvetica-Bold', color: '#dc2626', minWidth: 80, textAlign: 'right' },
  summaryBox: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  metricCard: { flex: 1, backgroundColor: '#f8fafc', borderWidth: 0.5, borderColor: '#e2e8f0', borderStyle: 'solid', borderRadius: 6, padding: 12 },
  metricLabel:{ fontSize: 8, color: '#94a3b8', marginBottom: 4, textTransform: 'uppercase' },
  metricValue:{ fontSize: 16, fontFamily: 'Helvetica-Bold' },
  catBar:     { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  catName:    { width: 100, color: '#374151' },
  catBarBg:   { flex: 1, backgroundColor: '#f3f4f6', height: 6, borderRadius: 3, marginHorizontal: 8 },
  catBarFill: { backgroundColor: '#2563eb', height: 6, borderRadius: 3 },
  catAmt:     { width: 70, textAlign: 'right', fontFamily: 'Helvetica-Bold' },
  footer:     { position: 'absolute', bottom: 30, left: 40, right: 40, textAlign: 'center', fontSize: 8, color: '#9ca3af', borderTopWidth: 0.5, borderTopColor: '#e5e7eb', borderTopStyle: 'solid', paddingTop: 8 },
  badge:      { backgroundColor: '#eff6ff', borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText:  { fontSize: 8, color: '#2563eb', fontFamily: 'Helvetica-Bold' },
})

function fmt(n: number) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n)
}

function fmtDate(s: string) {
  return new Date(s).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

interface Props {
  userName: string
  year: number
  month: number
  monthLabel: string
  totalIncome: number
  totalExpenses: number
  balance: number
  savingsRate: number
  incomes: any[]
  expenses: any[]
  categories: { name: string; total: number }[]
}

export function MonthlyReportPdf({ userName, monthLabel, totalIncome, totalExpenses, balance, savingsRate, incomes, expenses, categories }: Props) {
  const maxCat = categories[0]?.total ?? 1
  return (
    <Document title={`Rapport budget — ${monthLabel}`} author="BudgetOS">
      <Page size="A4" style={styles.page}>
        {/* En-tête */}
        <View style={styles.header}>
          <Text style={styles.logo}>💰 BudgetOS</Text>
          <Text style={styles.subtitle}>Rapport mensuel — {monthLabel}</Text>
          <Text style={styles.name}>{userName}</Text>
        </View>

        {/* Résumé */}
        <View style={styles.summaryBox}>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Revenus</Text>
            <Text style={[styles.metricValue, { color: '#059669' }]}>{fmt(totalIncome)}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Dépenses</Text>
            <Text style={[styles.metricValue, { color: '#dc2626' }]}>{fmt(totalExpenses)}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Solde</Text>
            <Text style={[styles.metricValue, { color: balance >= 0 ? '#059669' : '#dc2626' }]}>{fmt(balance)}</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={styles.metricLabel}>Taux épargne</Text>
            <Text style={[styles.metricValue, { color: savingsRate >= 20 ? '#059669' : '#f59e0b' }]}>{savingsRate}%</Text>
          </View>
        </View>

        {/* Revenus */}
        {incomes.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Revenus ({incomes.length})</Text>
            {incomes.map((inc: any, i: number) => (
              <View key={i} style={styles.row}>
                <Text style={styles.label}>{inc.name}</Text>
                <Text style={{ fontSize: 9, color: '#9ca3af', width: 100 }}>{inc.type}</Text>
                <Text style={styles.greenValue}>+{fmt(inc.amount)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Répartition catégories */}
        {categories.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Répartition des dépenses</Text>
            {categories.map((cat, i) => (
              <View key={i} style={styles.catBar}>
                <Text style={styles.catName}>{cat.name}</Text>
                <View style={styles.catBarBg}>
                  <View style={[styles.catBarFill, { width: `${Math.round((cat.total / maxCat) * 100)}%` }]} />
                </View>
                <Text style={styles.catAmt}>{fmt(cat.total)}</Text>
              </View>
            ))}
          </View>
        )}

        {/* Dépenses détaillées */}
        {expenses.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Dépenses détaillées ({expenses.length})</Text>
            {expenses.slice(0, 30).map((exp: any, i: number) => (
              <View key={i} style={styles.row}>
                <Text style={styles.label}>{exp.name}</Text>
                <Text style={{ fontSize: 9, color: '#9ca3af', width: 80 }}>{fmtDate(exp.date)}</Text>
                <Text style={{ fontSize: 9, color: '#9ca3af', width: 80 }}>{exp.category_id ?? 'Autre'}</Text>
                <Text style={styles.redValue}>-{fmt(exp.amount)}</Text>
              </View>
            ))}
            {expenses.length > 30 && (
              <Text style={{ fontSize: 9, color: '#9ca3af', marginTop: 6 }}>… et {expenses.length - 30} autres dépenses</Text>
            )}
          </View>
        )}

        {/* Footer */}
        <Text style={styles.footer}>
          BudgetOS — Rapport généré le {new Date().toLocaleDateString('fr-FR')} · Confidentiel
        </Text>
      </Page>
    </Document>
  )
}
