import { Box, ButtonBase, IconButton, Stack, Tooltip, Typography } from '@mui/material'
import { NavLink } from 'react-router-dom'
import { brandGradient } from '../../lib/theme'
import { useAuth } from '../../lib/use-auth'
import { BrandLogo } from '../common/brand-logo'
import { LogoutIcon } from '../common/icons'
import { UserBadge } from '../common/user-badge'
import { navItemsFor } from './nav-items'

export const SIDEBAR_WIDTH = 248

export function Sidebar() {
  const { user, logout } = useAuth()
  if (!user) return null

  return (
    <Box
      component="nav"
      aria-label="Main"
      sx={{
        width: SIDEBAR_WIDTH,
        flexShrink: 0,
        position: 'sticky',
        top: 0,
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        background: brandGradient,
        p: 2.5,
      }}
    >
      <Box sx={{ px: 0.5, mb: 4 }}>
        <BrandLogo inverted />
      </Box>

      <Typography sx={{ px: 1.5, mb: 1, fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', color: 'rgba(255,255,255,0.45)' }}>
        MENU
      </Typography>
      <Stack spacing={0.5} sx={{ flex: 1 }}>
        {navItemsFor(user.role).map((item) => (
          <ButtonBase
            key={item.path}
            component={NavLink}
            to={item.path}
            end
            sx={{
              justifyContent: 'flex-start',
              gap: 1.5,
              px: 1.5,
              py: 1.25,
              borderRadius: 2,
              fontSize: 14,
              fontWeight: 500,
              color: 'rgba(255,255,255,0.72)',
              transition: 'background-color 150ms, color 150ms',
              '& svg': { fontSize: 20 },
              '&:hover': { bgcolor: 'rgba(255,255,255,0.06)', color: '#fff' },
              '&.active': { bgcolor: 'rgba(255,255,255,0.12)', color: '#fff', fontWeight: 600 },
            }}
          >
            {item.icon}
            {item.label}
          </ButtonBase>
        ))}
      </Stack>

      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          p: 1.25,
          borderRadius: 2.5,
          bgcolor: 'rgba(255,255,255,0.06)',
          border: '1px solid rgba(255,255,255,0.08)',
        }}
      >
        <UserBadge user={user} inverted />
        <Tooltip title="Sign out">
          <IconButton aria-label="Sign out" onClick={logout} size="small" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            <LogoutIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Box>
    </Box>
  )
}
