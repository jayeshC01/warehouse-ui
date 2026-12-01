import { Box, Button, Chip, LinearProgress, Paper, Stack, Typography } from '@mui/material'
import { useQuery } from '@tanstack/react-query'
import { ErrorAlert } from '../../components/common/error-alert'
import { RefreshIcon, ShuttleIcon } from '../../components/common/icons'
import { PageHeader } from '../../components/common/page-header'
import { PageLoader } from '../../components/common/page-loader'
import { floorColors } from '../../lib/theme'
import { fetchShuttle, SHUTTLE_QUERY_KEY, type ShuttleStatus } from '../../lib/warehouse-api'

const STATUS_META: Record<ShuttleStatus, { label: string; description: string; color: string; bg: string }> = {
  IDLE: {
    label: 'Idle',
    description: 'Ready at transfer point A1 for the next load or unload.',
    color: '#166534',
    bg: floorColors.freeSoft,
  },
  BUSY: {
    label: 'Busy',
    description: 'Transferring a pallet between A1 and a storage location.',
    color: '#1e40af',
    bg: 'rgba(30,64,175,0.1)',
  },
  CHARGING: {
    label: 'Charging',
    description: 'Docked and charging.',
    color: '#92400e',
    bg: floorColors.transferSoft,
  },
  OFFLINE: {
    label: 'Offline',
    description: 'Unavailable for warehouse transfers.',
    color: '#991b1b',
    bg: floorColors.occupiedSoft,
  },
}

function batteryMeta(percent: number) {
  if (percent >= 50) return { label: 'Healthy', barColor: floorColors.free, chipColor: '#166534', chipBg: floorColors.freeSoft }
  if (percent >= 20) return { label: 'Low', barColor: floorColors.transfer, chipColor: '#92400e', chipBg: floorColors.transferSoft }
  return { label: 'Critical', barColor: floorColors.occupied, chipColor: '#991b1b', chipBg: floorColors.occupiedSoft }
}

export function ShuttlePage() {
  const shuttleQuery = useQuery({
    queryKey: SHUTTLE_QUERY_KEY,
    queryFn: fetchShuttle,
    refetchInterval: 10_000,
  })

  const shuttle = shuttleQuery.data
  const status = shuttle ? (STATUS_META[shuttle.status] ?? { label: shuttle.status, description: '', color: '#334155', bg: '#e2e8f0' }) : null
  const batteryPercent = shuttle ? Math.max(0, Math.min(100, shuttle.batteryPercent)) : 0
  const battery = batteryMeta(batteryPercent)

  return (
    <>
      <PageHeader
        title="Shuttle"
        subtitle="Identifier, status and battery of the shuttle."
        actions={
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={() => shuttleQuery.refetch()}
            disabled={shuttleQuery.isFetching}
          >
            Refresh
          </Button>
        }
      />

      {shuttleQuery.isLoading ? (
        <PageLoader fullScreen={false} />
      ) : shuttleQuery.isError && !shuttle ? (
        <Box sx={{ maxWidth: 520 }}>
          <ErrorAlert error={shuttleQuery.error} onRetry={() => shuttleQuery.refetch()} />
        </Box>
      ) : shuttle && status ? (
        <Stack spacing={2.5}>
          {shuttleQuery.isError && <ErrorAlert error={shuttleQuery.error} />}

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 3,
            }}
          >
            <Paper elevation={0} sx={{ p: 3, border: '1px solid', borderColor: 'divider' }}>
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
                  <Chip label={status.label} sx={{ bgcolor: status.bg, color: status.color, fontWeight: 600 }} />
                </Box>

                <Typography color="text.secondary" sx={{ fontSize: 14, lineHeight: 1.6 }}>
                  {status.description}
                </Typography>
              </Stack>
            </Paper>

            <Paper elevation={0} sx={{ p: 3, border: '1px solid', borderColor: 'divider' }}>
              <Stack spacing={2}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
                  <Box>
                    <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Battery</Typography>
                    <Typography variant="h5" component="p">
                      {batteryPercent}%
                    </Typography>
                  </Box>
                  <Chip label={battery.label} sx={{ bgcolor: battery.chipBg, color: battery.chipColor, fontWeight: 600 }} />
                </Box>

                <LinearProgress
                  variant="determinate"
                  value={batteryPercent}
                  aria-label="Battery level"
                  sx={{
                    height: 10,
                    borderRadius: 5,
                    bgcolor: 'divider',
                    '& .MuiLinearProgress-bar': {
                      borderRadius: 5,
                      bgcolor: battery.barColor,
                    },
                  }}
                />

                <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                  Backed by stored shuttle state in the database (read-only).
                </Typography>
              </Stack>
            </Paper>
          </Box>
        </Stack>
      ) : null}
    </>
  )
}
