import { Box, Typography } from '@mui/material'
import { floorColors } from '../../lib/theme'

const COLUMNS = ['A', 'B', 'C', 'D', 'E']
const ROWS = [5, 4, 3, 2, 1]
const OCCUPIED = new Set(['B2', 'C4', 'D1', 'E3', 'A4', 'C2', 'E5', 'B5', 'D3', 'A2'])

function cellStyle(code: string) {
  if (code === 'A1') return { bg: 'rgba(217,119,6,0.22)', border: floorColors.transfer, dot: '#fbbf24' }
  if (OCCUPIED.has(code)) return { bg: 'rgba(220,38,38,0.18)', border: 'rgba(248,113,113,0.55)', dot: '#f87171' }
  return { bg: 'rgba(22,163,74,0.16)', border: 'rgba(74,222,128,0.45)', dot: '#4ade80' }
}

export function FloorPreview() {
  return (
    <Box aria-hidden sx={{ width: '100%', maxWidth: 360 }}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: 1,
          p: 1.5,
          borderRadius: 3,
          bgcolor: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.08)',
          backdropFilter: 'blur(4px)',
        }}
      >
        {ROWS.flatMap((row) =>
          COLUMNS.map((column) => {
            const code = `${column}${row}`
            const style = cellStyle(code)
            return (
              <Box
                key={code}
                sx={{
                  aspectRatio: '1',
                  borderRadius: 1.5,
                  bgcolor: style.bg,
                  border: `1px solid ${style.border}`,
                  position: 'relative',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <Typography sx={{ fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.8)' }}>{code}</Typography>
                <Box
                  sx={{
                    position: 'absolute',
                    top: 5,
                    right: 5,
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    bgcolor: style.dot,
                  }}
                />
              </Box>
            )
          }),
        )}
      </Box>
      <Box sx={{ display: 'flex', gap: 2.5, mt: 2, flexWrap: 'wrap' }}>
        <LegendItem color="#4ade80" label="Free" />
        <LegendItem color="#f87171" label="Occupied" />
        <LegendItem color="#fbbf24" label="A1 transfer point" />
      </Box>
    </Box>
  )
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: color }} />
      <Typography sx={{ fontSize: 13, color: 'rgba(255,255,255,0.72)' }}>{label}</Typography>
    </Box>
  )
}
