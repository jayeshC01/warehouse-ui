import { Box, useMediaQuery, useTheme } from '@mui/material'
import { Outlet } from 'react-router-dom'
import { MOBILE_BOTTOM_NAV_HEIGHT, MobileBottomNav, MobileTopBar } from './mobile-nav'
import { Sidebar } from './sidebar'

export function AppShell() {
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true })

  return (
    <Box sx={{ display: 'flex', minHeight: '100dvh' }}>
      {isDesktop && <Sidebar />}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        {!isDesktop && <MobileTopBar />}
        <Box
          component="main"
          sx={{
            flex: 1,
            width: '100%',
            maxWidth: 1200,
            mx: 'auto',
            px: { xs: 2, sm: 3, md: 5 },
            pt: { xs: 2.5, md: 5 },
            pb: { xs: `${MOBILE_BOTTOM_NAV_HEIGHT + 24}px`, md: 5 },
          }}
        >
          <Outlet />
        </Box>
        {!isDesktop && <MobileBottomNav />}
      </Box>
    </Box>
  )
}
