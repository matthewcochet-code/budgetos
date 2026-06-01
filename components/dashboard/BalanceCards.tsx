import { Card } from '@/components/ui/card'
import { TrendingUp, CreditCard, Wallet, PiggyBank, BarChart3 } from 'lucide-react'
import { formatCurrency, formatPercent } from '@/lib/utils/currency'

interface Props {
  totalIncome: number
  totalExpenses: number
  balance: number
  savingsRate: number
  cumulativeBalance: number      // ← NOUVEAU : solde reporté tous mois confondus
  previousMonthBalance: number   // ← NOUVEAU : solde du mois précédent reporté
}

export function BalanceCards({
  totalIncome, totalExpenses, balance, savingsRate,
  cumulativeBalance, previousMonthBalance,
}: Props) {

  const cards = [
    {
      label: 'Solde du mois',
      value: formatCurrency(balance),
      icon: Wallet,
      color: balance >= 0 ? 'text-income' : 'text-expense',
      bg:    balance >= 0 ? 'bg-income/10' : 'bg-expense/10',
      sub:   balance >= 0 ? 'Budget positif ✓' : 'Attention au découvert',
    },
    {
      label: 'Revenus',
      value: formatCurrency(totalIncome),
      icon: TrendingUp,
      color: 'text-income',
      bg:    'bg-income/10',
      sub:   'Ce mois-ci',
    },
    {
      label: 'Dépenses',
      value: formatCurrency(totalExpenses),
      icon: CreditCard,
      color: 'text-expense',
      bg:    'bg-expense/10',
      sub:   totalIncome > 0
        ? `${Math.round((totalExpenses / totalIncome) * 100)}% du revenu`
        : '—',
    },
    {
      label: 'Taux d\'épargne',
      value: formatPercent(savingsRate),
      icon: PiggyBank,
      color: 'text-saving',
      bg:    'bg-saving/10',
      sub:   savingsRate >= 20 ? 'Excellent !' : savingsRate >= 10 ? 'Bien' : 'À améliorer',
    },
    {
      label: 'Solde cumulatif',
      value: formatCurrency(cumulativeBalance),
      icon: BarChart3,
      color: cumulativeBalance >= 0 ? 'text-primary' : 'text-expense',
      bg:    cumulativeBalance >= 0 ? 'bg-primary/10' : 'bg-expense/10',
      // Montre le report du mois précédent
      sub: previousMonthBalance !== 0
        ? `Reporté : ${previousMonthBalance >= 0 ? '+' : ''}${formatCurrency(previousMonthBalance)}`
        : 'Premier mois',
      tooltip: 'Cumul de tous les mois depuis le début',
    },
  ]

  return (
    <div className="grid grid-cols-5 gap-4">
      {cards.map(({ label, value, icon: Icon, color, bg, sub, tooltip }) => (
        <Card
          key={label}
          className="p-5 hover:shadow-md transition-shadow"
          title={tooltip}
        >
          <div className="flex items-start justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-muted-foreground mb-1 truncate">{label}</p>
              <p className={`text-xl font-bold ${color} truncate`}>{value}</p>
              <p className="text-xs text-muted-foreground mt-1 truncate">{sub}</p>
            </div>
            <div className={`w-9 h-9 rounded-lg ${bg} flex items-center justify-center shrink-0 ml-2`}>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
