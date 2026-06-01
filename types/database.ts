// Types générés manuellement pour BudgetOS
// Ces types correspondent exactement aux tables créées dans Supabase

export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; email: string; name: string | null; currency: string; created_at: string }
        Insert: { id: string; email: string; name?: string | null; currency?: string }
        Update: { name?: string | null; currency?: string }
      }
      monthly_periods: {
        Row: {
          id: string; user_id: string; year: number; month: number
          status: 'open' | 'closed'; total_income: number | null
          total_expenses: number | null; total_savings: number | null
          balance: number | null; opened_at: string; closed_at: string | null
          created_at: string
        }
        Insert: { user_id: string; year: number; month: number; status?: 'open' | 'closed' }
        Update: { status?: 'open' | 'closed'; total_income?: number | null; total_expenses?: number | null; total_savings?: number | null; balance?: number | null; closed_at?: string | null }
      }
      monthly_incomes: {
        Row: {
          id: string; period_id: string; user_id: string; name: string
          amount: number; type: string; is_recurring: boolean
          received_at: string | null; notes: string | null; created_at: string
        }
        Insert: { period_id: string; user_id: string; name: string; amount: number; type: string; is_recurring?: boolean; received_at?: string | null; notes?: string | null }
        Update: { name?: string; amount?: number; type?: string; is_recurring?: boolean; notes?: string | null }
      }
      monthly_expenses: {
        Row: {
          id: string; period_id: string; user_id: string; category_id: string | null
          fixed_charge_id: string | null; name: string; amount: number
          date: string; source: string; is_recurring: boolean
          notes: string | null; created_at: string
        }
        Insert: { period_id: string; user_id: string; name: string; amount: number; date: string; category_id?: string | null; fixed_charge_id?: string | null; source?: string; is_recurring?: boolean; notes?: string | null }
        Update: { name?: string; amount?: number; date?: string; category_id?: string | null; notes?: string | null }
      }
      categories: {
        Row: { id: string; user_id: string | null; name: string; icon: string; color: string; type: string; is_system: boolean }
        Insert: { user_id?: string | null; name: string; icon: string; color: string; type?: string; is_system?: boolean }
        Update: { name?: string; icon?: string; color?: string }
      }
      fixed_charges: {
        Row: {
          id: string; user_id: string; category_id: string | null; name: string
          current_amount: number; is_active: boolean; day_of_month: number | null
          created_at: string; updated_at: string
        }
        Insert: { user_id: string; name: string; current_amount: number; category_id?: string | null; day_of_month?: number | null; is_active?: boolean }
        Update: { name?: string; current_amount?: number; is_active?: boolean; day_of_month?: number | null }
      }
      fixed_charge_versions: {
        Row: { id: string; fixed_charge_id: string; amount: number; effective_from: string; effective_to: string | null; reason: string | null; created_at: string }
        Insert: { fixed_charge_id: string; amount: number; effective_from: string; reason?: string | null }
        Update: { effective_to?: string | null }
      }
      savings_goals: {
        Row: {
          id: string; user_id: string; name: string; description: string | null
          icon: string; color: string; target_amount: number; current_amount: number
          monthly_contribution: number | null; target_date: string | null
          status: 'active' | 'completed' | 'paused' | 'abandoned'; created_at: string
        }
        Insert: { user_id: string; name: string; target_amount: number; description?: string | null; icon?: string; color?: string; monthly_contribution?: number | null; target_date?: string | null }
        Update: { name?: string; target_amount?: number; current_amount?: number; monthly_contribution?: number | null; target_date?: string | null; status?: 'active' | 'completed' | 'paused' | 'abandoned' }
      }
      goal_contributions: {
        Row: { id: string; goal_id: string; amount: number; date: string; notes: string | null; created_at: string }
        Insert: { goal_id: string; amount: number; date?: string; notes?: string | null }
        Update: never
      }
      // V4 tables
      subscriptions: {
        Row: {
          id: string; user_id: string; name: string; amount: number
          frequency: 'weekly' | 'monthly' | 'annual'; category_id: string | null
          renewal_date: string; is_active: boolean; notes: string | null
          color: string; icon: string; created_at: string; updated_at: string
        }
        Insert: { user_id: string; name: string; amount: number; renewal_date: string; frequency?: 'weekly' | 'monthly' | 'annual'; category_id?: string | null; notes?: string | null; color?: string; icon?: string; is_active?: boolean }
        Update: { name?: string; amount?: number; frequency?: 'weekly' | 'monthly' | 'annual'; renewal_date?: string; category_id?: string | null; notes?: string | null; color?: string; icon?: string; is_active?: boolean }
      }
      category_rules: {
        Row: { id: string; user_id: string; pattern: string; category_id: string; priority: number; is_active: boolean; created_at: string }
        Insert: { user_id: string; pattern: string; category_id: string; priority?: number; is_active?: boolean }
        Update: { pattern?: string; category_id?: string; priority?: number; is_active?: boolean }
      }
      budget_envelopes: {
        Row: { id: string; user_id: string; category_id: string; month: number; year: number; amount_limit: number; created_at: string; updated_at: string }
        Insert: { user_id: string; category_id: string; month: number; year: number; amount_limit: number }
        Update: { amount_limit?: number }
      }
      debts: {
        Row: {
          id: string; user_id: string; name: string; initial_capital: number
          remaining_capital: number; interest_rate: number; monthly_payment: number
          end_date: string | null; category: 'mortgage' | 'car' | 'personal' | 'student' | 'other'
          is_active: boolean; notes: string | null; created_at: string; updated_at: string
        }
        Insert: { user_id: string; name: string; initial_capital: number; remaining_capital: number; interest_rate?: number; monthly_payment: number; end_date?: string | null; category?: 'mortgage' | 'car' | 'personal' | 'student' | 'other'; notes?: string | null }
        Update: { name?: string; remaining_capital?: number; interest_rate?: number; monthly_payment?: number; end_date?: string | null; category?: 'mortgage' | 'car' | 'personal' | 'student' | 'other'; notes?: string | null; is_active?: boolean }
      }
    }
  }
}

// Types simplifiés pour l'usage dans l'app
export type Profile = Database['public']['Tables']['profiles']['Row']
export type MonthlyPeriod = Database['public']['Tables']['monthly_periods']['Row']
export type MonthlyIncome = Database['public']['Tables']['monthly_incomes']['Row']
export type MonthlyExpense = Database['public']['Tables']['monthly_expenses']['Row']
export type Category = Database['public']['Tables']['categories']['Row']
export type FixedCharge = Database['public']['Tables']['fixed_charges']['Row']
export type FixedChargeVersion = Database['public']['Tables']['fixed_charge_versions']['Row']
export type SavingsGoal = Database['public']['Tables']['savings_goals']['Row']
export type GoalContribution = Database['public']['Tables']['goal_contributions']['Row']

// V4 types
export type Subscription = Database['public']['Tables']['subscriptions']['Row']
export type CategoryRule = Database['public']['Tables']['category_rules']['Row']
export type BudgetEnvelope = Database['public']['Tables']['budget_envelopes']['Row']
export type Debt = Database['public']['Tables']['debts']['Row']

export type SubscriptionFrequency = 'weekly' | 'monthly' | 'annual'
export type DebtCategory = 'mortgage' | 'car' | 'personal' | 'student' | 'other'
export type IncomeType = 'salary' | 'secondary' | 'exceptional' | 'freelance' | 'investment' | 'rental' | 'other'

export interface DashboardData {
  period: MonthlyPeriod | null
  totalIncome: number
  totalExpenses: number
  balance: number
  savingsRate: number
  recentExpenses: MonthlyExpense[]
  incomeList: MonthlyIncome[]
  expensesByCategory: { category: string; total: number; color: string; icon: string }[]
  monthlyTrend: { month: string; income: number; expenses: number }[]
  savingsGoals: SavingsGoal[]
  alerts: Alert[]
}

export interface Alert {
  type: 'anomaly' | 'overdraft_risk' | 'savings_drop' | 'info'
  title: string
  message: string
  severity: 'low' | 'medium' | 'high'
}
