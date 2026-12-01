import {
  AppBar,
  Box,
  ButtonBase,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Paper,
  Toolbar,
  Typography,
} from '@mui/material'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { brandGradient } from '../../lib/theme'
import { useAuth } from '../../lib/use-auth'
import { BrandLogo } from '../common/brand-logo'
import { ChevronRightIcon, CloseIcon, LogoutIcon, MenuIcon } from '../common/icons'
import { UserAvatar, UserBadge } from '../common/user-badge'
import { navItemsFor } from './nav-items'

export const MOBILE_TOP_BAR_HEIGHT = 64

export function MobileTopBar() {
  const { user, logout } = useAuth()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountAnchor, setAccountAnchor] = useState<HTMLElement | null>(null)

  useEffect(() => {
    if (!menuOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  if (!user) return null

  const items = navItemsFor(user.role)
  const isItemActive = (path: string) => (path === '/' ? pathname === '/' : pathname.startsWith(path))

  return (
    <>
      {menuOpen && (
        <Box
          aria-hidden
          onClick={() => setMenuOpen(false)}
          sx={{
            position: 'fixed',
            inset: 0,
            top: MOBILE_TOP_BAR_HEIGHT,
            bgcolor: 'rgba(15, 23, 42, 0.28)',
            backdropFilter: 'blur(4px)',
            zIndex: (theme) => theme.zIndex.appBar - 1,
          }}
        />
      )}

      <AppBar position="sticky" elevation={0} sx={{ background: brandGradient }}>
        <Toolbar sx={{ minHeight: MOBILE_TOP_BAR_HEIGHT, justifyContent: 'space-between', gap: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
            <IconButton
              edge="start"
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
              onClick={() => {
                setAccountAnchor(null)
                setMenuOpen((open) => !open)
              }}
              sx={{ color: '#fff' }}
            >
              {menuOpen ? <CloseIcon /> : <MenuIcon />}
            </IconButton>
            <BrandLogo inverted />
          </Box>

          <IconButton
            aria-label="Account"
            onClick={(e) => {
              setMenuOpen(false)
              setAccountAnchor(e.currentTarget)
            }}
            sx={{ p: 0.5 }}
          >
            <UserAvatar user={user} size={34} />
          </IconButton>

          <Menu
            anchorEl={accountAnchor}
            open={Boolean(accountAnchor)}
            onClose={() => setAccountAnchor(null)}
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
                setAccountAnchor(null)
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

        {menuOpen && (
          <Paper
            component="nav"
            aria-label="Main"
            elevation={0}
            sx={{
              position: 'absolute',
              top: '100%',
              left: 8,
              right: 8,
              p: 1,
              borderRadius: '0 0 16px 16px',
              bgcolor: 'background.paper',
              color: 'text.primary',
              border: '1px solid',
              borderColor: 'divider',
              borderTop: 0,
              boxShadow: '0 20px 40px rgba(15, 23, 42, 0.22)',
            }}
          >
            <Box
              aria-hidden
              sx={{
                position: 'absolute',
                top: -6,
                left: 20,
                width: 12,
                height: 12,
                transform: 'rotate(45deg)',
                bgcolor: 'background.paper',
              }}
            />
            <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
              {items.map((item, index) => {
                const active = isItemActive(item.path)
                const showDivider = index > 0 && !active && !isItemActive(items[index - 1].path)

                return (
                  <Box component="li" key={item.path} sx={{ position: 'relative' }}>
                    {showDivider && (
                      <Box
                        aria-hidden
                        sx={{
                          position: 'absolute',
                          top: 0,
                          left: 12,
                          right: 12,
                          height: '1px',
                          bgcolor: 'divider',
                        }}
                      />
                    )}
                    <ButtonBase
                      component={Link}
                      to={item.path}
                      onClick={() => setMenuOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      sx={{
                        width: '100%',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 1.5,
                        px: 1.5,
                        py: 1.25,
                        borderRadius: 2,
                        textAlign: 'left',
                        bgcolor: active ? 'rgba(30, 64, 175, 0.08)' : 'transparent',
                        transition: 'background-color 150ms',
                        '&:hover': { bgcolor: active ? 'rgba(30, 64, 175, 0.12)' : 'action.hover' },
                      }}
                    >
                      <Box
                        sx={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          flexShrink: 0,
                          display: 'grid',
                          placeItems: 'center',
                          bgcolor: active ? 'primary.main' : 'rgba(30, 64, 175, 0.08)',
                          color: active ? '#fff' : 'primary.main',
                          '& svg': { fontSize: 19 },
                        }}
                      >
                        {item.icon}
                      </Box>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography sx={{ fontWeight: 600, fontSize: 15, lineHeight: 1.3, color: 'text.primary' }}>
                          {item.label}
                        </Typography>
                        <Typography noWrap sx={{ fontSize: 12, lineHeight: 1.35, color: 'text.secondary' }}>
                          {item.description}
                        </Typography>
                      </Box>
                      <ChevronRightIcon sx={{ fontSize: 18, color: active ? 'primary.main' : 'text.secondary', flexShrink: 0 }} />
                    </ButtonBase>
                  </Box>
                )
              })}
            </Box>
          </Paper>
        )}
      </AppBar>
    </>
  )
}
