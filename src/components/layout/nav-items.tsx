import type { ReactNode } from 'react'
import { ChartIcon, GridIcon, ShuttleIcon, UsersIcon } from '../common/icons'
import type { Role } from '../../lib/use-auth'

export type NavItem = {
  label: string
  shortLabel?: string
  path: string
  icon: ReactNode
  roles?: Role[]
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Warehouse map', shortLabel: 'Map', path: '/', icon: <GridIcon /> },
  { label: 'Shuttle', path: '/shuttle', icon: <ShuttleIcon /> },
  { label: 'Dashboard', path: '/dashboard', icon: <ChartIcon />, roles: ['ADMIN', 'AUDITOR'] },
  { label: 'Users', path: '/users', icon: <UsersIcon />, roles: ['ADMIN'] },
]

export function navItemsFor(role: Role) {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role))
}
