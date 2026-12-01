import { Navigate, Route, Routes } from 'react-router-dom'
import { DashboardPage } from './app/dashboard/dashboard-page'
import { LoginPage } from './app/login/login-page'
import { MapPage } from './app/map/map-page'
import { ShuttlePage } from './app/shuttle/shuttle-page'
import { UsersPage } from './app/users/users-page'
import { PageLoader } from './components/common/page-loader'
import { RequireAuth } from './components/common/require-auth'
import { AppShell } from './components/layout/app-shell'
import { useAuth } from './lib/use-auth'

export default function App() {
  const { loading } = useAuth()
  if (loading) return <PageLoader />

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route index element={<MapPage />} />
        <Route path="shuttle" element={<ShuttlePage />} />
        <Route
          path="dashboard"
          element={
            <RequireAuth roles={['ADMIN', 'AUDITOR']}>
              <DashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="users"
          element={
            <RequireAuth roles={['ADMIN']}>
              <UsersPage />
            </RequireAuth>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
