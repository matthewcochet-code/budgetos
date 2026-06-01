import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from '@/components/ui/toaster'
import QueryProvider from '@/components/providers/QueryProvider'

export const metadata: Metadata = {
  title: 'BudgetOS — Gestion de budget personnel',
  description: 'Gérez votre budget, suivez vos dépenses et atteignez vos objectifs d\'épargne.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body>
          <QueryProvider>
            {children}
            <Toaster />
          </QueryProvider>
      </body>
    </html>
  )
}