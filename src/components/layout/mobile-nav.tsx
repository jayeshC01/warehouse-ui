import {
  AppBar,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Paper,
  Toolbar,
} from '@mui/material'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { brandGradient } from '../../lib/theme'
import { useAuth } from '../../lib/use-auth'
import { BrandLogo } from '../common/brand-logo'
import { LogoutIcon } from '../common/icons'
import { UserAvatar, UserBadge } from '../common/user-badge'
import { navItemsFor } from './nav-items'

export const MOBILE_TOP_BAR_HEIGHT = 64
export const MOBILE_BOTTOM_NAV_HEIGHT = 64

export function MobileTopBar() {
  const { user, logout } = useAuth()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  if (!user) return null

  return (
    <AppBar position="sticky" elevation={0} sx={{ background: brandGradient }}>
      <Toolbar sx={{ minHeight: MOBILE_TOP_BAR_HEIGHT, justifyContent: 'space-between' }}>
        <BrandLogo inverted />
        <IconButton aria-label="Account" onClick={(e) => setAnchor(e.currentTarget)} sx={{ p: 0.5 }}>
          <UserAvatar user={user} size={34} />
        </IconButton>
        <Menu
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={() => setAnchor(null)}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          transformOrigin={{ vertical: 'top', horizontal: 'right' }}
          slotProps={{ paper: { sx: { mt: 1, minWidth: 220 } } }}
        >
          <Box sx={{ px: 2, py: 1.25 }}>
            <UserBadge user={user} />
          </Box>
          <Divider />
          <MenuItem
            onClick={() => {
              setAnchor(null)
              logout()
            }}
          >
            <ListItemIcon>
              <LogoutIcon fontSize="small" />
            </ListItemIcon>
            Sign out
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  )
}

export function MobileBottomNav() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  if (!user) return null

  return (
    <Paper
      component="nav"
      aria-label="Main"
      elevation={0}
      square
      sx={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        zIndex: (theme) => theme.zIndex.appBar,
        borderTop: '1px solid',
        borderColor: 'divider',
        pb: 'env(safe-area-inset-bottom)',
      }}
    >
      <BottomNavigation value={pathname} showLabels sx={{ height: MOBILE_BOTTOM_NAV_HEIGHT }}>
        {navItemsFor(user.role).map((item) => (
          <BottomNavigationAction
            key={item.path}
            component={Link}
            to={item.path}
            value={item.path}
            label={item.shortLabel ?? item.label}
            icon={item.icon}
            sx={{ minWidth: 0, '& .MuiBottomNavigationAction-label': { fontSize: 12, mt: 0.25 } }}
          />
        ))}
      </BottomNavigation>
    </Paper>
  )
}
