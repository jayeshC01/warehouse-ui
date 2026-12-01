import { Box, LinearProgress, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { ShuttleIcon } from '../../components/common/icons'
import { PageHeader } from '../../components/common/page-header'
import { QueryContent } from '../../components/common/query-content'
import { RefreshButton } from '../../components/common/refresh-button'
import { SectionCard } from '../../components/common/section-card'
import { StatusPill } from '../../components/common/status-pill'
import { floorColors, type StatusTone } from '../../lib/theme'
import { fetchShuttle, type Shuttle, SHUTTLE_QUERY_KEY, type ShuttleStatus } from '../../lib/warehouse-api'

const STATUS_META: Record<ShuttleStatus, { label: string; description: string; tone: StatusTone }> = {
  IDLE: { label: 'Idle', description: 'Ready at transfer point A1 for the next load or unload.', tone: 'success' },
  BUSY: { label: 'Busy', description: 'Transferring a pallet between A1 and a storage location.', tone: 'info' },
  CHARGING: { label: 'Charging', description: 'Docked and charging.', tone: 'warning' },
  OFFLINE: { label: 'Offline', description: 'Unavailable for warehouse transfers.', tone: 'danger' },
}

function batteryMeta(percent: number): { label: string; tone: StatusTone; barColor: string } {
  if (percent >= 50) return { label: 'Healthy', tone: 'success', barColor: floorColors.free }
  if (percent >= 20) return { label: 'Low', tone: 'warning', barColor: floorColors.transfer }
  return { label: 'Critical', tone: 'danger', barColor: floorColors.occupied }
}

export function ShuttlePage() {
  const shuttleQuery = useQuery({
    queryKey: SHUTTLE_QUERY_KEY,
    queryFn: fetchShuttle,
    refetchInterval: 10_000,
  })

  return (
    <>
      <PageHeader
        title="Shuttle"
        subtitle="Identifier, status and battery of the shuttle."
        actions={<RefreshButton onClick={() => shuttleQuery.refetch()} refreshing={shuttleQuery.isFetching} />}
      />
      <QueryContent query={shuttleQuery}>{(shuttle) => <ShuttleCards shuttle={shuttle} />}</QueryContent>
    </>
  )
}

function ShuttleCards({ shuttle }: { shuttle: Shuttle }) {
  const status = STATUS_META[shuttle.status] ?? { label: shuttle.status, description: '', tone: 'neutral' }
  const batteryPercent = Math.max(0, Math.min(100, shuttle.batteryPercent))
  const battery = batteryMeta(batteryPercent)

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 3 }}>
      <SectionCard padding={3}>
        <Stack spacing={2.5}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Box
                sx={{
                  width: 44,
                  height: 44,
                  borderRadius: 2.5,
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: 'rgba(30,64,175,0.08)',
                  color: 'primary.main',
                }}
              >
                <ShuttleIcon />
              </Box>
              <Box>
                <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Shuttle ID</Typography>
                <Typography variant="h5" component="p">
                  {shuttle.id}
                </Typography>
              </Box>
            </Box>
            <StatusPill label={status.label} tone={status.tone} size="medium" />
          </Box>

          <Typography color="text.secondary" sx={{ fontSize: 14, lineHeight: 1.6 }}>
            {status.description}
          </Typography>
        </Stack>
      </SectionCard>

      <SectionCard padding={3}>
        <Stack spacing={2}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
            <Box>
              <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Battery</Typography>
              <Typography variant="h5" component="p">
                {batteryPercent}%
              </Typography>
            </Box>
            <StatusPill label={battery.label} tone={battery.tone} size="medium" />
          </Box>

          <LinearProgress
            variant="determinate"
            value={batteryPercent}
            aria-label="Battery level"
            sx={{
              height: 10,
              borderRadius: 5,
              bgcolor: 'divider',
              '& .MuiLinearProgress-bar': { borderRadius: 5, bgcolor: battery.barColor },
            }}
          />

          <Typography color="text.secondary" sx={{ fontSize: 13 }}>
            Backed by stored shuttle state in the database (read-only).
          </Typography>
        </Stack>
      </SectionCard>
    </Box>
  )
}
