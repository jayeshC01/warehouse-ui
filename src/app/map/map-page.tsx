import { EmptyState } from '../../components/common/empty-state'
import { GridIcon } from '../../components/common/icons'
import { PageHeader } from '../../components/common/page-header'

export function MapPage() {
  return (
    <>
      <PageHeader title="Warehouse map" subtitle="Live view of the 5 × 5 floor." />
      <EmptyState icon={<GridIcon />} title="Coming next" message="The floor grid, pallet details, load and unload will appear here." />
    </>
  )
}
