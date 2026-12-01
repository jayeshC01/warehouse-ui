import { Box, Button, Paper, Typography } from '@mui/material'
import { BrandLogo } from '../../components/common/brand-logo'
import { ROLE_LABELS, useAuth } from '../../lib/use-auth'

// Placeholder until the app shell and warehouse map are built
export function HomePage() {
  const { user, logout } = useAuth()
  if (!user) return null
  return (
    <Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Paper elevation={0} sx={{ p: 4, maxWidth: 420, width: '100%', border: '1px solid', borderColor: 'divider' }}>
        <BrandLogo />
        <Typography variant="h6" component="h1" sx={{ mt: 3 }}>
          Signed in as {user.username}
        </Typography>
        <Typography color="text.secondary">Role: {ROLE_LABELS[user.role]}</Typography>
        <Button variant="outlined" sx={{ mt: 3 }} onClick={logout}>
          Sign out
        </Button>
      </Paper>
    </Box>
  )
}
