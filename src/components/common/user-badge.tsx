import { Avatar, Box, Typography } from '@mui/material'
import { ROLE_LABELS, type User } from '../../lib/use-auth'

type BadgeUser = Pick<User, 'username' | 'role'>

const ROLE_COLORS = { ADMIN: '#7c3aed', AUDITOR: '#0891b2', TECHNICIAN: '#d97706' }

export function UserAvatar({ user, size = 36 }: { user: BadgeUser; size?: number }) {
  return (
    <Avatar sx={{ width: size, height: size, fontSize: size * 0.42, fontWeight: 600, bgcolor: ROLE_COLORS[user.role] }}>
      {user.username.charAt(0).toUpperCase()}
    </Avatar>
  )
}

export function UserBadge({ user, inverted = false, showRole = true }: { user: BadgeUser; inverted?: boolean; showRole?: boolean }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, minWidth: 0 }}>
      <UserAvatar user={user} />
      <Box sx={{ minWidth: 0 }}>
        <Typography noWrap sx={{ fontWeight: 600, fontSize: 14, color: inverted ? '#fff' : 'text.primary' }}>
          {user.username}
        </Typography>
        {showRole && (
          <Typography sx={{ fontSize: 12, color: inverted ? 'rgba(255,255,255,0.6)' : 'text.secondary' }}>
            {ROLE_LABELS[user.role]}
          </Typography>
        )}
      </Box>
    </Box>
  )
}
