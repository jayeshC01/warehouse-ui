import type { ReactNode } from 'react'
import { ChartIcon, GridIcon, ShuttleIcon, UsersIcon } from '../common/icons'
import type { Role } from '../../lib/use-auth'

export type NavItem = {
  label: string
  description: string
  path: string
  icon: ReactNode
  roles?: Role[]
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Warehouse map', description: 'Live 5 × 5 floor, load & unload', path: '/', icon: <GridIcon /> },
  { label: 'Shuttle', description: 'Identifier, status and battery', path: '/shuttle', icon: <ShuttleIcon /> },
  {
    label: 'Dashboard',
    description: 'Occupancy counts, chart & search',
    path: '/dashboard',
    icon: <ChartIcon />,
    roles: ['ADMIN', 'AUDITOR'],
  },
  {
    label: 'Users',
    description: 'Create accounts, roles & access',
    path: '/users',
    icon: <UsersIcon />,
    roles: ['ADMIN'],
  },
]

export function navItemsFor(role: Role) {
  return NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role))
}
