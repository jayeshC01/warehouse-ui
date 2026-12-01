import { Navigate, Route, Routes } from 'react-router-dom'
import { HomePage } from './app/home/home-page'
import { LoginPage } from './app/login/login-page'
import { RequireAuth } from './components/common/require-auth'
import { useAuth } from './lib/use-auth'
import { PageLoader } from './components/common/page-loader'

export default function App() {
  const { loading } = useAuth()
  if (loading) return <PageLoader />

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <RequireAuth>
            <HomePage />
          </RequireAuth>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
