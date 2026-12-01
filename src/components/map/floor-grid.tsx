import { Box, ButtonBase, Paper, Typography } from '@mui/material'
import { FLOOR_CODES } from '../../lib/floor'
import { floorColors } from '../../lib/theme'
import type { LocationCell } from '../../lib/warehouse-api'

type FloorGridProps = {
  locations: LocationCell[]
  selectedCode: string | null
  onSelect: (code: string) => void
}

function cellVisual(cell: LocationCell) {
  if (cell.type === 'TRANSFER') {
    return {
      bg: floorColors.transferSoft,
      border: floorColors.transfer,
      borderStyle: 'dashed',
      dot: floorColors.transfer,
      textColor: '#92400e',
      stateLabel: 'Transfer',
      ariaState: 'Transfer point',
    }
  }
  if (cell.occupied && cell.pallet) {
    return {
      bg: floorColors.occupiedSoft,
      border: 'rgba(220,38,38,0.45)',
      borderStyle: 'solid',
      dot: floorColors.occupied,
      textColor: '#991b1b',
      stateLabel: 'Occupied',
      ariaState: `Occupied, ${cell.pallet.palletNumber}`,
    }
  }
  return {
    bg: floorColors.freeSoft,
    border: 'rgba(22,163,74,0.4)',
    borderStyle: 'solid',
    dot: floorColors.free,
    textColor: '#166534',
    stateLabel: 'Free',
    ariaState: 'Free',
  }
}

export function FloorGrid({ locations, selectedCode, onSelect }: FloorGridProps) {
  const byCode = new Map(locations.map((loc) => [loc.code, loc]))

  return (
    <Paper elevation={0} sx={{ p: { xs: 1.5, sm: 2.5 }, border: '1px solid', borderColor: 'divider' }}>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1.5, sm: 2.5 }, mb: 2 }}>
        <LegendItem color={floorColors.free} label="Free" />
        <LegendItem color={floorColors.occupied} label="Occupied" />
        <LegendItem color={floorColors.transfer} label="A1 Transfer point" />
      </Box>

      <Box
        role="grid"
        aria-label="Warehouse floor grid"
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
          gap: { xs: 0.75, sm: 1.25 },
        }}
      >
        {FLOOR_CODES.map((code) => {
          const cell = byCode.get(code)
          if (!cell) return null
          const visual = cellVisual(cell)
          const selected = selectedCode === code

          return (
            <ButtonBase
              key={code}
              onClick={() => onSelect(code)}
              aria-label={`Location ${code}, ${visual.ariaState}`}
              aria-pressed={selected}
              data-location={code}
              data-state={cell.type === 'TRANSFER' ? 'transfer' : cell.occupied ? 'occupied' : 'free'}
              sx={{
                minWidth: 0,
                minHeight: { xs: 64, sm: 84, md: 92 },
                p: { xs: 0.75, sm: 1.25 },
                borderRadius: 2,
                bgcolor: visual.bg,
                border: '1.5px',
                borderStyle: visual.borderStyle,
                borderColor: selected ? 'primary.main' : visual.border,
                boxShadow: selected ? '0 0 0 2px rgba(30,64,175,0.28)' : 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'stretch',
                justifyContent: 'space-between',
                textAlign: 'left',
                transition: 'transform 120ms, box-shadow 120ms, border-color 120ms',
                '&:hover': {
                  borderColor: selected ? 'primary.main' : 'text.primary',
                  transform: 'translateY(-1px)',
                },
                '&:focus-visible': {
                  outline: '2px solid',
                  outlineColor: 'primary.main',
                  outlineOffset: 2,
                },
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 0.5 }}>
                <Typography sx={{ fontSize: { xs: 12, sm: 14 }, fontWeight: 700, color: 'text.primary', lineHeight: 1.1 }}>
                  {code}
                </Typography>
                <Box
                  aria-hidden
                  sx={{
                    width: { xs: 7, sm: 8 },
                    height: { xs: 7, sm: 8 },
                    borderRadius: '50%',
                    bgcolor: visual.dot,
                    flexShrink: 0,
                  }}
                />
              </Box>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  sx={{
                    fontSize: { xs: 10, sm: 11 },
                    fontWeight: 600,
                    color: visual.textColor,
                    lineHeight: 1.2,
                  }}
                >
                  {visual.stateLabel}
                </Typography>
                {cell.pallet && (
                  <Typography
                    noWrap
                    sx={{
                      display: { xs: 'none', sm: 'block' },
                      fontSize: 11,
                      fontWeight: 500,
                      color: 'text.secondary',
                      mt: 0.25,
                    }}
                  >
                    {cell.pallet.palletNumber}
                  </Typography>
                )}
              </Box>
            </ButtonBase>
          )
        })}
      </Box>
    </Paper>
  )
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Box aria-hidden sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: color, flexShrink: 0 }} />
      <Typography sx={{ fontSize: 13, color: 'text.secondary', fontWeight: 500 }}>{label}</Typography>
    </Box>
  )
}
