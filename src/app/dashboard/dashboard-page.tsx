import { EmptyState } from '../../components/common/empty-state'
import { ChartIcon } from '../../components/common/icons'
import { PageHeader } from '../../components/common/page-header'

export function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" subtitle="Occupancy today and over the past seven days." />
      <EmptyState icon={<ChartIcon />} title="Coming next" message="Occupancy counts, the seven-day chart and pallet search will appear here." />
    </>
  )
}
