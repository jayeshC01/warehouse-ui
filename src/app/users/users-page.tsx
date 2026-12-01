import { EmptyState } from '../../components/common/empty-state'
import { UsersIcon } from '../../components/common/icons'
import { PageHeader } from '../../components/common/page-header'

export function UsersPage() {
  return (
    <>
      <PageHeader title="Users" subtitle="Create accounts, assign roles and manage access." />
      <EmptyState icon={<UsersIcon />} title="Coming next" message="The user list with role, password and access controls will appear here." />
    </>
  )
}
