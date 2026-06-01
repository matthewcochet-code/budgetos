// lib/services/pdf.service.ts
// Génération de rapports PDF avec @react-pdf/renderer

import React from 'react'
import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer'
import { formatCurrency, formatPercent } from '@/lib/utils/currency'
import { formatMonthYear } from '@/lib/utils/date'

// ── Styles PDF ───────────────────────────────────────────────

const styles = StyleSheet.create({
  page: {
    fontFamily: 'Helvetica',
    fontSize: 10,
    paddingTop: 40,
    paddingBottom: 50,
    paddingHorizontal: 40,
    backgroundColor: '#ffffff',
    color: '#1a1a1a',
  },
  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 28,
    paddingBottom: 16,
    borderBottom: '1px solid #e5e7eb',
  },
  headerLeft: {},
  title: { fontSize: 22, fontFamily: 'Helvetica-Bold', color: '#2563eb', marginBottom: 2 },
  subtitle: { fontSize: 11, color: '#6b7280' },
  headerRight: { textAlign: 'right' },
  periodLabel: { fontSize: 14, fontFamily: 'Helvetica-Bold', color: '#1a1a1a' },
  generatedAt: { fontSize: 9, color: '#9ca3af', marginTop: 2 },
  // Metric cards
  metricsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  metricCard: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    border: '0.5px solid #e5e7eb',
  },
  metricLabel: { fontSize: 8, color: '#6b7280', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 4 },
  metricValue: { fontSize: 18, fontFamily: 'Helvetica-Bold' },
  metricIncome: { color: '#059669' },
  metricExpense: { color: '#dc2626' },
  metricBalance: { color: '#2563eb' },
  metricSaving: { color: '#7c3aed' },
  // Sections
  section: { marginBottom: 20 },
  sectionTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: '#374151',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
    paddingBottom: 6,
    borderBottom: '0.5px solid #e5e7eb',
  },
  // Table
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f3f4f6',
    padding: '6 8',
    borderRadius: 4,
    marginBottom: 2,
  },
  tableRow: {
    flexDirection: 'row',
    padding: '6 8',
    borderBottom: '0.5px solid #f3f4f6',
  },
  tableRowAlt: {
    flexDirection: 'row',
    padding: '6 8',
    backgroundColor: '#fafafa',
    borderBottom: '0.5px solid #f3f4f6',
  },
  colDate: { width: '15%', fontSize: 9, color: '#6b7280' },
  colName: { flex: 1, fontSize: 9 },
  colCategory: { width: '20%', fontSize: 9, color: '#6b7280' },
  colAmount: { width: '18%', textAlign: 'right', fontFamily: 'Helvetica-Bold', fontSize: 9 },
  colAmountExpense: { color: '#dc2626' },
  colAmountIncome: { color: '#059669' },
  // Category bars
  catRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  catName: { width: '25%', fontSize: 9, color: '#374151' },
  catBarBg: { flex: 1, height: 6, backgroundColor: '#e5e7eb', borderRadius: 3, marginHorizontal: 8 },
  catBar: { height: 6, backgroundColor: '#3b82f6', borderRadius: 3 },
  catAmount: { width: '20%', textAlign: 'right', fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#374151' },
  catPct: { width: '10%', textAlign: 'right', fontSize: 8, color: '#9ca3af' },
  // Savings
  goalRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  goalName: { flex: 1, fontSize: 9 },
  goalBarBg: { width: '40%', height: 6, backgroundColor: '#e5e7eb', borderRadius: 3, marginHorizontal: 8 },
  goalBar: { height: 6, borderRadius: 3 },
  goalPct: { width: '10%', textAlign: 'right', fontSize: 9, color: '#6b7280' },
  goalAmount: { width: '20%', textAlign: 'right', fontSize: 9, fontFamily: 'Helvetica-Bold' },
  // Footer
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTop: '0.5px solid #e5e7eb',
    paddingTop: 8,
  },
  footerText: { fontSize: 8, color: '#9ca3af' },
  // Info box
  infoBox: {
    backgroundColor: '#eff6ff',
    border: '0.5px solid #bfdbfe',
    borderRadius: 6,
    padding: 10,
    marginBottom: 16,
  },
  infoText: { fontSize: 9, color: '#1d4ed8', lineHeight: 1.5 },
})

// ── Types ────────────────────────────────────────────────────

export interface PDFReportData {
  userName: string
  year: number
  month: number
  totalIncome: number
  totalExpenses: number
  balance: number
  savingsRate: number
  incomes: Array<{ name: string; amount: number; type: string; received_at: string | null }>
  expenses: Array<{ name: string; amount: number; date: string; category_id: string | null }>
  expensesByCategory: Array<{ category: string; total: number }>
  savingsGoals: Array<{ name: string; icon: string; current_amount: number; target_amount: number; color: string }>
}

// ── Composant React PDF ──────────────────────────────────────

export function MonthlyReportPDF({ data }: { data: PDFReportData }) {
  const periodLabel = formatMonthYear(data.year, data.month)
  const now = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const maxCategoryAmount = data.expensesByCategory[0]?.total ?? 1

  return React.createElement(Document, { title: `Rapport ${periodLabel} — BudgetOS` },
    React.createElement(Page, { size: 'A4', style: styles.page },

      // ── Header ──
      React.createElement(View, { style: styles.header },
        React.createElement(View, { style: styles.headerLeft },
          React.createElement(Text, { style: styles.title }, '💰 BudgetOS'),
          React.createElement(Text, { style: styles.subtitle }, 'Rapport mensuel de budget personnel'),
        ),
        React.createElement(View, { style: styles.headerRight },
          React.createElement(Text, { style: styles.periodLabel }, periodLabel.charAt(0).toUpperCase() + periodLabel.slice(1)),
          React.createElement(Text, { style: styles.generatedAt }, `Généré le ${now}`),
        )
      ),

      // ── Métriques ──
      React.createElement(View, { style: styles.metricsRow },
        React.createElement(View, { style: styles.metricCard },
          React.createElement(Text, { style: styles.metricLabel }, 'Revenus'),
          React.createElement(Text, { style: [styles.metricValue, styles.metricIncome] }, `+${formatCurrency(data.totalIncome)}`),
        ),
        React.createElement(View, { style: styles.metricCard },
          React.createElement(Text, { style: styles.metricLabel }, 'Dépenses'),
          React.createElement(Text, { style: [styles.metricValue, styles.metricExpense] }, `-${formatCurrency(data.totalExpenses)}`),
        ),
        React.createElement(View, { style: styles.metricCard },
          React.createElement(Text, { style: styles.metricLabel }, 'Solde'),
          React.createElement(Text, { style: [styles.metricValue, data.balance >= 0 ? styles.metricBalance : styles.metricExpense] },
            `${data.balance >= 0 ? '+' : ''}${formatCurrency(data.balance)}`
          ),
        ),
        React.createElement(View, { style: styles.metricCard },
          React.createElement(Text, { style: styles.metricLabel }, 'Épargne'),
          React.createElement(Text, { style: [styles.metricValue, styles.metricSaving] }, `${data.savingsRate.toFixed(1)}%`),
        ),
      ),

      // ── Dépenses par catégorie ──
      data.expensesByCategory.length > 0 && React.createElement(View, { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, 'Répartition par catégorie'),
        ...data.expensesByCategory.map(cat =>
          React.createElement(View, { style: styles.catRow, key: cat.category },
            React.createElement(Text, { style: styles.catName }, cat.category),
            React.createElement(View, { style: styles.catBarBg },
              React.createElement(View, { style: [styles.catBar, { width: `${Math.round((cat.total / maxCategoryAmount) * 100)}%` }] })
            ),
            React.createElement(Text, { style: styles.catPct }, `${Math.round((cat.total / data.totalExpenses) * 100)}%`),
            React.createElement(Text, { style: styles.catAmount }, formatCurrency(cat.total)),
          )
        )
      ),

      // ── Revenus ──
      data.incomes.length > 0 && React.createElement(View, { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, 'Revenus du mois'),
        React.createElement(View, { style: styles.tableHeader },
          React.createElement(Text, { style: [styles.colName, { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#374151' }] }, 'Source'),
          React.createElement(Text, { style: [styles.colCategory, { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#374151' }] }, 'Type'),
          React.createElement(Text, { style: [styles.colAmount, { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#374151' }] }, 'Montant'),
        ),
        ...data.incomes.map((inc, i) =>
          React.createElement(View, { style: i % 2 === 0 ? styles.tableRow : styles.tableRowAlt, key: i },
            React.createElement(Text, { style: styles.colName }, inc.name),
            React.createElement(Text, { style: styles.colCategory }, inc.type),
            React.createElement(Text, { style: [styles.colAmount, styles.colAmountIncome] }, `+${formatCurrency(inc.amount)}`),
          )
        )
      ),

      // ── Top dépenses ──
      data.expenses.length > 0 && React.createElement(View, { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, `Dépenses du mois (${data.expenses.length} transactions)`),
        React.createElement(View, { style: styles.tableHeader },
          React.createElement(Text, { style: [styles.colDate, { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#374151' }] }, 'Date'),
          React.createElement(Text, { style: [styles.colName, { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#374151' }] }, 'Intitulé'),
          React.createElement(Text, { style: [styles.colCategory, { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#374151' }] }, 'Catégorie'),
          React.createElement(Text, { style: [styles.colAmount, { fontSize: 8, fontFamily: 'Helvetica-Bold', color: '#374151' }] }, 'Montant'),
        ),
        ...data.expenses.slice(0, 30).map((exp, i) =>
          React.createElement(View, { style: i % 2 === 0 ? styles.tableRow : styles.tableRowAlt, key: i },
            React.createElement(Text, { style: styles.colDate },
              exp.date ? new Date(exp.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) : '-'
            ),
            React.createElement(Text, { style: styles.colName }, exp.name),
            React.createElement(Text, { style: styles.colCategory }, exp.category_id ?? 'Autre'),
            React.createElement(Text, { style: [styles.colAmount, styles.colAmountExpense] }, `-${formatCurrency(exp.amount)}`),
          )
        ),
        data.expenses.length > 30 && React.createElement(Text, {
          style: { fontSize: 8, color: '#9ca3af', textAlign: 'center', marginTop: 6 }
        }, `… et ${data.expenses.length - 30} autres transactions`)
      ),

      // ── Objectifs épargne ──
      data.savingsGoals.length > 0 && React.createElement(View, { style: styles.section },
        React.createElement(Text, { style: styles.sectionTitle }, 'Objectifs d\'épargne'),
        ...data.savingsGoals.map((goal, i) => {
          const pct = Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100))
          return React.createElement(View, { style: styles.goalRow, key: i },
            React.createElement(Text, { style: styles.goalName }, `${goal.icon} ${goal.name}`),
            React.createElement(View, { style: styles.goalBarBg },
              React.createElement(View, { style: [styles.goalBar, { width: `${pct}%`, backgroundColor: goal.color }] })
            ),
            React.createElement(Text, { style: styles.goalPct }, `${pct}%`),
            React.createElement(Text, { style: styles.goalAmount },
              `${formatCurrency(goal.current_amount)} / ${formatCurrency(goal.target_amount)}`
            ),
          )
        })
      ),

      // ── Footer ──
      React.createElement(View, { style: styles.footer, fixed: true },
        React.createElement(Text, { style: styles.footerText }, `BudgetOS — Rapport ${periodLabel}`),
        React.createElement(Text, { style: styles.footerText, render: ({ pageNumber, totalPages }: any) => `Page ${pageNumber} / ${totalPages}` }),
        React.createElement(Text, { style: styles.footerText }, `Généré le ${now}`),
      )
    )
  )
}
