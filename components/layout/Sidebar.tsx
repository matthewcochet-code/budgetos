'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import { cn } from '@/lib/utils/cn'
import { createClient } from '@/lib/supabase/client'
import {
  LayoutDashboard, TrendingUp, CreditCard, Repeat, Target,
  BarChart2, Calendar, Settings, LogOut, DollarSign,
  Bell, Upload, GitCompare, Landmark, Calculator, Users,
  RefreshCw, Wallet, ShieldAlert, Zap, FileBarChart, Heart, CalendarDays
} from 'lucide-react'
import { useToast } from '@/components/ui/toaster'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme/theme-toggle'

const navItems = [
  { label: 'Tableau de bord', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Revenus',         href: '/income',    icon: TrendingUp },
  { label: 'Dépenses',        href: '/expenses',  icon: CreditCard },
  { label: 'Charges fixes',   href: '/fixed-charges', icon: Repeat },
]
 
const analyseItems = [
  { label: 'Objectifs',       href: '/savings',         icon: Target },
  { label: 'Analytique',      href: '/analytics',       icon: BarChart2 },
  { label: 'Rapport annuel',  href: '/reports/annual',  icon: FileBarChart },
  { label: 'Calendrier',      href: '/calendar',        icon: CalendarDays },
  { label: 'Santé financière',href: '/health-score',    icon: Heart },
  { label: 'Comparer',        href: '/compare',         icon: GitCompare },
  { label: 'Historique',      href: '/history',         icon: Calendar },
]

const v4Items = [
  { label: 'Abonnements',  href: '/subscriptions', icon: RefreshCw,  badge: 'NEW' },
  { label: 'Budget',       href: '/budget',        icon: Wallet,     badge: 'NEW' },
  { label: 'Dettes',       href: '/dettes',        icon: ShieldAlert, badge: 'NEW' },
]
 
const v3Items = [
  { label: 'Patrimoine',  href: '/patrimoine',  icon: Landmark },
  { label: 'Simulation',  href: '/simulation',  icon: Calculator },
  { label: 'Famille',     href: '/famille',     icon: Users },
]
 
const toolItems = [
  { label: 'Importer CSV',        href: '/import',          icon: Upload },
  { label: 'Règles catégories',   href: '/settings/rules',  icon: Zap },
  { label: 'Notifications',       href: '/notifications',   icon: Bell,   notif: true },
  { label: 'Paramètres',          href: '/settings',        icon: Settings },
]
 
export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()
  const { toast } = useToast()
  const supabase = createClient()
 
  const { data: unreadCount = 0 } = useQuery({
    queryKey: ['notifications-unread'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return 0
      const { count } = await supabase
        .from('notifications')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('is_read', false)
      return count ?? 0
    },
    refetchInterval: 30000,
  })
 
  const handleSignOut = async () => {
    await supabase.auth.signOut()
    toast({ title: 'Déconnexion réussie', variant: 'success' })
    router.push('/auth/login')
    router.refresh()
  }
 
  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + '/')
 
  const NavLink = ({ href, icon: Icon, label, badge, notif }: {
    href: string; icon: any; label: string; badge?: string; notif?: boolean
  }) => (
    <Link
      href={href}
      className={cn(
        'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
        isActive(href)
          ? 'bg-primary/10 text-primary'
          : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
      )}
    >
      <div className="relative">
        <Icon className="w-4 h-4" />
        {notif && unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-red-500 text-white text-[9px] rounded-full flex items-center justify-center font-bold">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </div>
      <span className="flex-1">{label}</span>
      {badge && (
        <span className="text-[9px] font-bold bg-primary text-white px-1.5 py-0.5 rounded-full">
          {badge}
        </span>
      )}
      {notif && unreadCount > 0 && (
        <span className="bg-red-100 text-red-600 text-[10px] font-semibold px-1.5 py-0.5 rounded-full">
          {unreadCount}
        </span>
      )}
    </Link>
  )
 
  return (
    <aside className="flex flex-col h-full w-60 bg-background border-r border-border">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-5 py-4 border-b border-border">
        <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
          <DollarSign className="w-4 h-4 text-white" />
        </div>
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground tracking-tight">BudgetOS</span>
          <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-bold">V4</span>
        </div>
      </div>
 
      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto">
        <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Budget
        </p>
        {navItems.map(item => <NavLink key={item.href} {...item} />)}
 
        <p className="px-3 mb-1.5 mt-4 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Analyse
        </p>
        {analyseItems.map(item => <NavLink key={item.href} {...item} />)}

        <p className="px-3 mb-1.5 mt-4 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Gestion V4
        </p>
        {v4Items.map(item => <NavLink key={item.href} {...item} />)}
 
        <p className="px-3 mb-1.5 mt-4 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Intelligence V3
        </p>
        {v3Items.map(item => <NavLink key={item.href} {...item} />)}
 
        <p className="px-3 mb-1.5 mt-4 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
          Outils
        </p>
        {toolItems.map(item => <NavLink key={item.href} {...item} />)}
      </nav>
 
      <div className="p-3 border-t border-border">
  <div className="flex items-center justify-between mb-2"> {/* ← AJOUT */}
    <ThemeToggle />                                         {/* ← AJOUT */}
  </div>                                                    {/* ← AJOUT */}
  <Button
    variant="ghost"
    className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive"
    onClick={handleSignOut}
  >
    <LogOut className="w-4 h-4" />
    Déconnexion
  </Button>
</div>
    </aside>
  )
}
