import { Box, type SxProps, type Theme, Typography } from '@mui/material'

type LegendProps = {
  items: { color: string; label: string }[]
  inverted?: boolean
  sx?: SxProps<Theme>
}

export function Legend({ items, inverted = false, sx }: LegendProps) {
  return (
    <Box sx={[{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1.5, sm: 2.5 } }, ...(Array.isArray(sx) ? sx : [sx])]}>
      {items.map((item) => (
        <Box key={item.label} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Box aria-hidden sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: item.color, flexShrink: 0 }} />
          <Typography sx={{ fontSize: 13, fontWeight: 500, color: inverted ? 'rgba(255,255,255,0.72)' : 'text.secondary' }}>
            {item.label}
          </Typography>
        </Box>
      ))}
    </Box>
  )
}
