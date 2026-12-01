import { Box, Button, Stack } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ErrorAlert } from '../../components/common/error-alert'
import { RefreshIcon } from '../../components/common/icons'
import { PageHeader } from '../../components/common/page-header'
import { PageLoader } from '../../components/common/page-loader'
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

  const data = dashboardQuery.data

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
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={handleRefresh}
            disabled={dashboardQuery.isFetching}
          >
            Refresh
          </Button>
        }
      />

      {dashboardQuery.isLoading ? (
        <PageLoader fullScreen={false} />
      ) : dashboardQuery.isError && !data ? (
        <Box sx={{ maxWidth: 520 }}>
          <ErrorAlert error={dashboardQuery.error} onRetry={() => dashboardQuery.refetch()} />
        </Box>
      ) : data ? (
        <Stack spacing={3}>
          {dashboardQuery.isError && <ErrorAlert error={dashboardQuery.error} />}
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
        </Stack>
      ) : null}
    </>
  )
}
