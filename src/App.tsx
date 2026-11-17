import { lazy } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AuthProvider, useAuth } from './app/auth'
import { Layout } from './app/Layout'
import { LoginPage } from './features/auth/LoginPage'
import { DashboardPage } from './features/dashboard/DashboardPage'
import { isSupabaseConfigured } from './lib/supabase'

const BudgetsPage = lazy(() => import('./features/budgets/BudgetsPage').then((m) => ({ default: m.BudgetsPage })))
const CategoriesPage = lazy(() => import('./features/categories/CategoriesPage').then((m) => ({ default: m.CategoriesPage })))
const InsightsPage = lazy(() => import('./features/insights/InsightsPage').then((m) => ({ default: m.InsightsPage })))
const MenuPage = lazy(() => import('./features/settings/MenuPage').then((m) => ({ default: m.MenuPage })))
const SettingsPage = lazy(() => import('./features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const TransactionForm = lazy(() => import('./features/transactions/TransactionForm').then((m) => ({ default: m.TransactionForm })))
const TransactionsPage = lazy(() => import('./features/transactions/TransactionsPage').then((m) => ({ default: m.TransactionsPage })))
const WalletsPage = lazy(() => import('./features/wallets/WalletsPage').then((m) => ({ default: m.WalletsPage })))

function Gate() {
  const { user, ready } = useAuth()
  if (!user) {
    if (!ready) return null
    return <LoginPage />
  }
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="transactions" element={<TransactionsPage />} />
        <Route path="transactions/new" element={<TransactionForm />} />
        <Route path="transactions/:id" element={<TransactionForm />} />
        <Route path="budgets" element={<BudgetsPage />} />
        <Route path="menu" element={<MenuPage />} />
        <Route path="wallets" element={<WalletsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="insights" element={<InsightsPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-md p-6 pt-16">
        <h1 className="text-xl font-bold">Konfigurasi belum lengkap</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-label-2">
          Isi <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> di file <code>.env</code> (lokal) atau Environment Variables di Vercel, lalu build ulang.
        </p>
      </div>
    )
  }
  return (
    <AuthProvider>
      <BrowserRouter>
        <Gate />
      </BrowserRouter>
    </AuthProvider>
  )
}
