import { Box } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { PageHeader } from '../../components/common/page-header'
import { QueryContent } from '../../components/common/query-content'
import { RefreshButton } from '../../components/common/refresh-button'
import { OccupancyChart } from '../../components/dashboard/occupancy-chart'
import { OccupancySummary } from '../../components/dashboard/occupancy-summary'
import { PalletLedger } from '../../components/dashboard/pallet-ledger'
import { RecentActivity } from '../../components/dashboard/recent-activity'
import { DASHBOARD_QUERY_KEY, fetchDashboard, PALLETS_QUERY_KEY } from '../../lib/dashboard-api'

const POLL_INTERVAL_MS = 5_000

export function DashboardPage() {
  const queryClient = useQueryClient()
  const dashboardQuery = useQuery({
    queryKey: DASHBOARD_QUERY_KEY,
    queryFn: fetchDashboard,
    refetchInterval: POLL_INTERVAL_MS,
  })

  function handleRefresh() {
    dashboardQuery.refetch()
    queryClient.invalidateQueries({ queryKey: PALLETS_QUERY_KEY })
  }

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Occupancy today and over the past seven days."
        actions={
          <RefreshButton onClick={handleRefresh} refreshing={dashboardQuery.isFetching} />
        }
      />

      <QueryContent query={dashboardQuery} spacing={3}>
        {(data) => (
          <>
            <OccupancySummary data={data} />

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', lg: '1.45fr 1fr' },
                gap: 3,
                alignItems: 'start',
              }}
            >
              <OccupancyChart data={data} />
              <RecentActivity events={data.recentActivity} />
            </Box>

            <PalletLedger />
          </>
        )}
      </QueryContent>
    </>
  )
}
