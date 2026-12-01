import { Box, Divider, Stack, Typography } from '@mui/material'
import type { ActivityEvent } from '../../lib/dashboard-api'
import { formatWarehouseTime } from '../../lib/format'
import { SectionCard } from '../common/section-card'
import { StatusPill } from '../common/status-pill'

export function RecentActivity({ events }: { events: ActivityEvent[] }) {
  return (
    <SectionCard title="Recent activity" subtitle="Latest 10 pallet loads and unloads.">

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
                sx={{
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: { xs: 'stretch', sm: 'flex-start' },
                  justifyContent: 'space-between',
                  gap: { xs: 0.5, sm: 1.5 },
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                    <StatusPill label={isLoad ? 'Loaded' : 'Unloaded'} tone={isLoad ? 'success' : 'warning'} size="compact" />
                    <Typography sx={{ fontWeight: 600, fontSize: 14 }}>
                      {event.palletNumber}
                    </Typography>
                    <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
                      {isLoad ? `→ ${event.locationCode}` : `from ${event.locationCode}`}
                    </Typography>
                  </Box>
                  <Typography
                    color="text.secondary"
                    sx={{ fontSize: 13, mt: 0.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: { xs: 'normal', sm: 'nowrap' } }}
                  >
                    {event.productName} · by {event.by}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: 12, color: 'text.secondary', flexShrink: 0, textAlign: { xs: 'left', sm: 'right' } }}>
                  {formatWarehouseTime(event.at)}
                </Typography>
              </Box>
            )
          })}
        </Stack>
      )}
    </SectionCard>
  )
}
