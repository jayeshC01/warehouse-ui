import { Box, Paper, Typography } from '@mui/material'

declare const __API_BASE_URL__: string // injected by vite.config.ts

export default function App() {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', minHeight: '100vh', p: 2 }}>
      <Paper sx={{ p: 4, maxWidth: 480 }}>
        <Typography variant="h5" component="h1" gutterBottom>
          Warehouse
        </Typography>
        <Typography color="text.secondary">Project setup. API: {__API_BASE_URL__}</Typography>
      </Paper>
    </Box>
  )
}
