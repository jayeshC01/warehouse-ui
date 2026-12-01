import { apiRequest } from './api-client'

export type LocationType = 'TRANSFER' | 'STORAGE'
export type PalletStatus = 'IN_STOCK' | 'UNLOADED'
export type ShuttleStatus = 'IDLE' | 'BUSY' | 'CHARGING' | 'OFFLINE'

export type Pallet = {
  id: string
  palletNumber: string
  barcode: string
  productName: string
  quantity: number
  locationCode: string
  status: PalletStatus
  loadedAt: string
  loadedBy: string
  unloadedAt: string | null
  unloadedBy: string | null
}

export type LocationCell = {
  code: string
  type: LocationType
  occupied: boolean
  pallet: Pallet | null
}

export type LoadPalletInput = {
  palletNumber: string
  barcode: string
  productName: string
  quantity: number
}

export type Shuttle = {
  id: string
  status: ShuttleStatus
  batteryPercent: number
}

export const LOCATIONS_QUERY_KEY = ['locations'] as const
export const SHUTTLE_QUERY_KEY = ['shuttle'] as const

export function fetchLocations(): Promise<LocationCell[]> {
  return apiRequest<LocationCell[]>('/api/locations/')
}

export function fetchShuttle(): Promise<Shuttle> {
  return apiRequest<Shuttle>('/api/shuttle/')
}

export function loadPallet(code: string, input: LoadPalletInput, idempotencyKey: string): Promise<LocationCell> {
  return apiRequest<LocationCell>(`/api/locations/${encodeURIComponent(code)}/load/`, {
    method: 'POST',
    body: input,
    headers: { 'Idempotency-Key': idempotencyKey },
  })
}

export function unloadPallet(code: string, palletId: string, idempotencyKey: string): Promise<Pallet> {
  return apiRequest<Pallet>(`/api/locations/${encodeURIComponent(code)}/unload/`, {
    method: 'POST',
    body: { palletId },
    headers: { 'Idempotency-Key': idempotencyKey },
  })
}
