import { apiRequest, type PageResponse } from './api-client'
import type { User } from './use-auth'

export type AssignableRole = 'AUDITOR' | 'TECHNICIAN'
// Admins can be created but not changed later
export type CreatableRole = AssignableRole | 'ADMIN'

export type ManagedUser = User & {
  version: number
}

export type CreateUserInput = {
  username: string
  password: string
  role: CreatableRole
}

export const ASSIGNABLE_ROLES: { value: AssignableRole; label: string }[] = [
  { value: 'TECHNICIAN', label: 'Technician' },
  { value: 'AUDITOR', label: 'Auditor' },
]

export const CREATABLE_ROLES: { value: CreatableRole; label: string }[] = [
  ...ASSIGNABLE_ROLES,
  { value: 'ADMIN', label: 'Admin' },
]

export const USERS_QUERY_KEY = ['users'] as const

const USERNAME_RE = /^[A-Za-z0-9._-]+$/

export function validateUsername(value: string): string | undefined {
  const trimmed = value.trim()
  if (trimmed.length < 3 || trimmed.length > 150 || !USERNAME_RE.test(trimmed)) {
    return "Use 3–150 letters, digits, '.', '_' or '-' only."
  }
  return undefined
}

export function validatePassword(value: string): string | undefined {
  const errors: string[] = []
  if (value.length < 12) errors.push(`Must be at least 12 characters long (it has ${value.length}).`)
  if (value.length > 128) errors.push(`Must be at most 128 characters long (it has ${value.length}).`)
  if (/\s/.test(value)) errors.push('Must not contain spaces.')
  return errors.length > 0 ? errors.join(' ') : undefined
}

export function fetchUsers(page = 0, size = 20): Promise<PageResponse<ManagedUser>> {
  return apiRequest<PageResponse<ManagedUser>>(`/api/users/?page=${page}&size=${size}`)
}

export function createUser(input: CreateUserInput, idempotencyKey: string): Promise<ManagedUser> {
  return apiRequest<ManagedUser>('/api/users/', {
    method: 'POST',
    body: input,
    headers: { 'Idempotency-Key': idempotencyKey },
  })
}

export function changeUserRole(id: string, role: AssignableRole, version: number): Promise<ManagedUser> {
  return apiRequest<ManagedUser>(`/api/users/${encodeURIComponent(id)}/role/`, {
    method: 'PATCH',
    body: { role, version },
  })
}

export function resetUserPassword(id: string, password: string, version: number): Promise<void> {
  return apiRequest<void>(`/api/users/${encodeURIComponent(id)}/password/`, {
    method: 'PUT',
    body: { password, version },
  })
}

export function setUserBlocked(id: string, blocked: boolean, version: number): Promise<ManagedUser> {
  const action = blocked ? 'block' : 'unblock'
  return apiRequest<ManagedUser>(`/api/users/${encodeURIComponent(id)}/${action}/`, {
    method: 'POST',
    body: { version },
  })
}
