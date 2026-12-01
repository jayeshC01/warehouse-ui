import { Box, Chip, Divider, Paper, Stack, Typography } from '@mui/material'
import type { ActivityEvent } from '../../lib/dashboard-api'
import { formatWarehouseTime } from '../../lib/format'
import { floorColors } from '../../lib/theme'

export function RecentActivity({ events }: { events: ActivityEvent[] }) {
  return (
    <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, border: '1px solid', borderColor: 'divider' }}>
      <Typography variant="h6" component="h2">
        Recent activity
      </Typography>
      <Typography color="text.secondary" sx={{ fontSize: 13, mt: 0.5, mb: 2 }}>
        Latest 10 pallet loads and unloads.
      </Typography>

      {events.length === 0 ? (
        <Typography color="text.secondary" sx={{ fontSize: 14, py: 3, textAlign: 'center' }}>
          No pallet movements recorded yet.
        </Typography>
      ) : (
        <Stack divider={<Divider flexItem />} spacing={1.5}>
          {events.map((event, index) => {
            const isLoad = event.type === 'LOAD'
            return (
              <Box
                key={`${event.type}-${event.palletNumber}-${event.at}-${index}`}
                sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1.5 }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <Chip
                      label={isLoad ? 'Loaded' : 'Unloaded'}
                      size="small"
                      sx={{
                        fontWeight: 600,
                        fontSize: 11,
                        height: 22,
                        bgcolor: isLoad ? floorColors.freeSoft : floorColors.transferSoft,
                        color: isLoad ? '#166534' : '#92400e',
                      }}
                    />
                    <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
                      {event.palletNumber}
                    </Typography>
                    <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                      {isLoad ? `→ ${event.locationCode}` : `from ${event.locationCode}`}
                    </Typography>
                  </Box>
                  <Typography noWrap color="text.secondary" sx={{ fontSize: 13, mt: 0.5 }}>
                    {event.productName} · by {event.by}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: 12, color: 'text.secondary', flexShrink: 0, textAlign: 'right' }}>
                  {formatWarehouseTime(event.at)}
                </Typography>
              </Box>
            )
          })}
        </Stack>
      )}
    </Paper>
  )
}
