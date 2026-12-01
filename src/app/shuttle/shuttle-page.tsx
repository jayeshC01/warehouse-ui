import { EmptyState } from '../../components/common/empty-state'
import { ShuttleIcon } from '../../components/common/icons'
import { PageHeader } from '../../components/common/page-header'

export function ShuttlePage() {
  return (
    <>
      <PageHeader title="Shuttle" subtitle="Identifier, status and battery of the shuttle." />
      <EmptyState icon={<ShuttleIcon />} title="Coming next" message="Shuttle status from the database will appear here." />
    </>
  )
}
