import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { type Role, useAuth } from '../../lib/use-auth'
import { PageLoader } from './page-loader'

export function RequireAuth({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <PageLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return children
}
