import { Box, CircularProgress } from '@mui/material'

export function PageLoader({ fullScreen = true }: { fullScreen?: boolean }) {
  return (
    <Box sx={{ minHeight: fullScreen ? '100dvh' : 320, display: 'grid', placeItems: 'center' }}>
      <CircularProgress aria-label="Loading" />
    </Box>
  )
}
