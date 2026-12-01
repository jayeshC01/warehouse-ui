import { Box, Paper, Typography } from '@mui/material'
import type { ReactNode } from 'react'

export function EmptyState({ icon, title, message }: { icon: ReactNode; title: string; message: string }) {
  return (
    <Paper
      elevation={0}
      sx={{ p: { xs: 4, md: 6 }, textAlign: 'center', border: '1px dashed', borderColor: 'divider', bgcolor: 'transparent' }}
    >
      <Box
        sx={{
          width: 56,
          height: 56,
          mx: 'auto',
          mb: 2,
          borderRadius: 3,
          display: 'grid',
          placeItems: 'center',
          color: 'primary.main',
          bgcolor: 'rgba(30,64,175,0.08)',
          '& svg': { fontSize: 28 },
        }}
      >
        {icon}
      </Box>
      <Typography variant="h6">{title}</Typography>
      <Typography color="text.secondary" sx={{ mt: 0.5, maxWidth: 420, mx: 'auto' }}>
        {message}
      </Typography>
    </Paper>
  )
}
