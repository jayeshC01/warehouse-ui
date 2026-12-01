declare const __API_BASE_URL__: string // injected by vite.config.ts

const TOKEN_KEY = 'warehouse.token'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly requestId?: string

  constructor(status: number, code: string, message: string, requestId?: string) {
    super(message)
    this.status = status
    this.code = code
    this.requestId = requestId
  }
}

export const tokenStore = {
  key: TOKEN_KEY,
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

let unauthorizedListener: ((error: ApiError) => void) | null = null

/** Called when a request sent with a token comes back 401 (expired, logged out elsewhere or blocked). */
export function onUnauthorized(listener: ((error: ApiError) => void) | null) {
  unauthorizedListener = listener
}

export type PageResponse<T> = {
  content: T[]
  page: number
  size: number
  totalElements: number
  totalPages: number
  first: boolean
  last: boolean
}

export function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  // randomUUID needs a secure context; getRandomValues works over plain HTTP too
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  body?: unknown
  headers?: Record<string, string>
}

export async function apiRequest<T>(path: string, { method = 'GET', body, headers = {} }: RequestOptions = {}): Promise<T> {
  const token = tokenStore.get()
  const requestHeaders: Record<string, string> = { Accept: 'application/json', ...headers }
  if (token) requestHeaders.Authorization = `Token ${token}`
  if (body !== undefined) requestHeaders['Content-Type'] = 'application/json'

  let response: Response
  try {
    response = await fetch(`${__API_BASE_URL__}${path}`, {
      method,
      headers: requestHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server. Check your connection and try again.')
  }

  if (response.status === 204) return undefined as T

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const error = new ApiError(
      response.status,
      data?.code ?? 'SERVER_ERROR',
      data?.message ?? 'An unexpected error occurred. Please try again later.',
      data?.requestId,
    )
    if (response.status === 401 && token) unauthorizedListener?.(error)
    throw error
  }
  return data as T
}
