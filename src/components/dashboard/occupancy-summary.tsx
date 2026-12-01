import { Box, LinearProgress, Typography } from '@mui/material'
import type { DashboardData } from '../../lib/dashboard-api'
import { floorColors } from '../../lib/theme'
import { SectionCard } from '../common/section-card'

export function OccupancySummary({ data }: { data: DashboardData }) {
  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
        gap: 2,
      }}
    >
      <StatCard label="Occupied" value={String(data.occupied)} hint={`of ${data.capacity} storage slots`} dotColor={floorColors.occupied} />
      <StatCard label="Free capacity" value={String(data.free)} hint="available for load" dotColor={floorColors.free} />
      <SectionCard padding={2.5}>
        <Typography sx={{ fontSize: 13, color: 'text.secondary', fontWeight: 500 }}>Occupancy</Typography>
        <Typography variant="h4" component="p" sx={{ mt: 0.75, fontSize: { xs: 26, md: 30 } }}>
          {data.occupancyPercent}%
        </Typography>
        <LinearProgress
          variant="determinate"
          value={Math.max(0, Math.min(100, data.occupancyPercent))}
          aria-label="Current occupancy percentage"
          sx={{
            mt: 1.5,
            height: 6,
            borderRadius: 3,
            bgcolor: 'divider',
            '& .MuiLinearProgress-bar': { borderRadius: 3, bgcolor: 'primary.main' },
          }}
        />
      </SectionCard>
      <StatCard label="Total capacity" value={String(data.capacity)} hint="A2–E5 storage · A1 transfer" />
    </Box>
  )
}

function StatCard({ label, value, hint, dotColor }: { label: string; value: string; hint: string; dotColor?: string }) {
  return (
    <SectionCard padding={2.5}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {dotColor && <Box aria-hidden sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: dotColor, flexShrink: 0 }} />}
        <Typography sx={{ fontSize: 13, color: 'text.secondary', fontWeight: 500 }}>{label}</Typography>
      </Box>
      <Typography variant="h4" component="p" sx={{ mt: 0.75, fontSize: { xs: 26, md: 30 } }}>
        {value}
      </Typography>
      <Typography sx={{ mt: 0.75, fontSize: 12, color: 'text.secondary' }}>{hint}</Typography>
    </SectionCard>
  )
}
