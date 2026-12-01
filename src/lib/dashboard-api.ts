import { apiRequest, type PageResponse } from './api-client'
import type { Pallet, PalletStatus } from './warehouse-api'

export type DailyOccupancy = {
  date: string
  occupied: number
  free: number
}

export type ActivityEvent = {
  type: 'LOAD' | 'UNLOAD'
  palletNumber: string
  productName: string
  locationCode: string
  at: string
  by: string
}

export type DashboardData = {
  capacity: number
  occupied: number
  free: number
  occupancyPercent: number
  history: DailyOccupancy[]
  recentActivity: ActivityEvent[]
}

export type PalletFilterParams = {
  page: number
  size: number
  status?: PalletStatus
  search?: string
}

export const DASHBOARD_QUERY_KEY = ['dashboard'] as const
export const PALLETS_QUERY_KEY = ['pallets'] as const

export function fetchDashboard(): Promise<DashboardData> {
  return apiRequest<DashboardData>('/api/dashboard/')
}

export function fetchPallets({ page, size, status, search }: PalletFilterParams): Promise<PageResponse<Pallet>> {
  const params = new URLSearchParams({ page: String(page), size: String(size) })
  if (status) params.set('status', status)
  if (search?.trim()) params.set('search', search.trim())
  return apiRequest<PageResponse<Pallet>>(`/api/pallets/?${params.toString()}`)
}
