import { Box, Typography } from '@mui/material'
import { WarehouseIcon } from './icons'

export function BrandLogo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: 2.5,
          display: 'grid',
          placeItems: 'center',
          color: '#fff',
          background: 'linear-gradient(135deg, #3b5bdb 0%, #1e40af 100%)',
          boxShadow: inverted ? '0 0 0 1px rgba(255,255,255,0.18)' : '0 6px 16px rgba(30,64,175,0.28)',
        }}
      >
        <WarehouseIcon fontSize="small" />
      </Box>
      <Box sx={{ lineHeight: 1 }}>
        <Typography sx={{ fontWeight: 700, fontSize: 18, color: inverted ? '#fff' : 'text.primary', lineHeight: 1.1 }}>
          StackYard
        </Typography>
        <Typography sx={{ fontSize: 12, color: inverted ? 'rgba(255,255,255,0.65)' : 'text.secondary' }}>
          Warehouse management
        </Typography>
      </Box>
    </Box>
  )
}
