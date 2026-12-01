import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { ErrorAlert } from '../../components/common/error-alert'
import { PlusIcon, RefreshIcon } from '../../components/common/icons'
import { PageHeader } from '../../components/common/page-header'
import { PageLoader } from '../../components/common/page-loader'
import { UserBadge } from '../../components/common/user-badge'
import { CreateUserDialog } from '../../components/users/create-user-dialog'
import { ChangeRoleDialog, ResetPasswordDialog, UserStatusDialog } from '../../components/users/user-action-dialogs'
import { floorColors } from '../../lib/theme'
import { ROLE_LABELS } from '../../lib/use-auth'
import { fetchUsers, type ManagedUser, USERS_QUERY_KEY } from '../../lib/users-api'

type DialogState =
  | { type: 'none' }
  | { type: 'create' }
  | { type: 'role'; user: ManagedUser }
  | { type: 'password'; user: ManagedUser }
  | { type: 'status'; user: ManagedUser }

function StatusChip({ status }: { status: ManagedUser['status'] }) {
  const blocked = status === 'BLOCKED'
  return (
    <Chip
      label={blocked ? 'Blocked' : 'Active'}
      size="small"
      sx={{
        fontWeight: 600,
        bgcolor: blocked ? floorColors.occupiedSoft : floorColors.freeSoft,
        color: blocked ? '#991b1b' : '#166534',
      }}
    />
  )
}

function UserActions({
  user,
  onSelectDialog,
}: {
  user: ManagedUser
  onSelectDialog: (state: DialogState) => void
}) {
  if (user.role === 'ADMIN') {
    return (
      <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>
        Protected
      </Typography>
    )
  }

  return (
    <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', justifyContent: { xs: 'flex-start', md: 'flex-end' }, gap: 1 }}>
      <Button size="small" variant="outlined" onClick={() => onSelectDialog({ type: 'role', user })}>
        Change role
      </Button>
      <Button size="small" variant="outlined" onClick={() => onSelectDialog({ type: 'password', user })}>
        Reset password
      </Button>
      <Button
        size="small"
        variant="outlined"
        color={user.status === 'ACTIVE' ? 'error' : 'primary'}
        onClick={() => onSelectDialog({ type: 'status', user })}
      >
        {user.status === 'ACTIVE' ? 'Block' : 'Unblock'}
      </Button>
    </Stack>
  )
}

export function UsersPage() {
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true })
  const queryClient = useQueryClient()

  const [page, setPage] = useState(0)
  const [size, setSize] = useState(20)
  const [dialog, setDialog] = useState<DialogState>({ type: 'none' })
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const usersQuery = useQuery({
    queryKey: [...USERS_QUERY_KEY, page, size],
    queryFn: () => fetchUsers(page, size),
  })

  const data = usersQuery.data
  const users = data?.content ?? []
  const subtitle = data
    ? `Create accounts, assign roles and manage access · ${data.totalElements} accounts`
    : 'Create accounts, assign roles and manage access.'

  function invalidateUsers() {
    queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY })
  }

  function closeWithNotice(message: string) {
    setDialog({ type: 'none' })
    setSuccessMessage(message)
    invalidateUsers()
  }

  return (
    <>
      <PageHeader
        title="Users"
        subtitle={subtitle}
        actions={
          <>
            <Button
              variant="outlined"
              startIcon={<RefreshIcon />}
              onClick={() => usersQuery.refetch()}
              disabled={usersQuery.isFetching}
            >
              Refresh
            </Button>
            <Button
              variant="contained"
              startIcon={<PlusIcon />}
              onClick={() => {
                setSuccessMessage(null)
                setDialog({ type: 'create' })
              }}
            >
              Create user
            </Button>
          </>
        }
      />

      {usersQuery.isLoading ? (
        <PageLoader fullScreen={false} />
      ) : usersQuery.isError && !data ? (
        <Box sx={{ maxWidth: 520 }}>
          <ErrorAlert error={usersQuery.error} onRetry={() => usersQuery.refetch()} />
        </Box>
      ) : data ? (
        <Stack spacing={2.5}>
          {usersQuery.isError && <ErrorAlert error={usersQuery.error} />}
          {successMessage && (
            <Alert severity="success" onClose={() => setSuccessMessage(null)}>
              {successMessage}
            </Alert>
          )}

          {isDesktop ? (
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
              <Table aria-label="Users">
                <TableHead>
                  <TableRow>
                    <TableCell>User</TableCell>
                    <TableCell>Role</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {users.map((u) => (
                    <TableRow key={u.id} data-user={u.username}>
                      <TableCell>
                        <UserBadge user={u} showRole={false} />
                      </TableCell>
                      <TableCell>{ROLE_LABELS[u.role]}</TableCell>
                      <TableCell>
                        <StatusChip status={u.status} />
                      </TableCell>
                      <TableCell align="right">
                        <UserActions
                          user={u}
                          onSelectDialog={(next) => {
                            setSuccessMessage(null)
                            setDialog(next)
                          }}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Stack spacing={1.5}>
              {users.map((u) => (
                <Paper key={u.id} data-user={u.username} elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider' }}>
                  <Stack spacing={1.5}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5 }}>
                      <UserBadge user={u} />
                      <StatusChip status={u.status} />
                    </Box>
                    <UserActions
                      user={u}
                      onSelectDialog={(next) => {
                        setSuccessMessage(null)
                        setDialog(next)
                      }}
                    />
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}

          <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
            <TablePagination
              component="div"
              count={data.totalElements}
              page={page}
              onPageChange={(_, nextPage) => setPage(nextPage)}
              rowsPerPage={size}
              onRowsPerPageChange={(e) => {
                setSize(Number(e.target.value))
                setPage(0)
              }}
              rowsPerPageOptions={[10, 20, 50]}
              sx={{
                '& .MuiTablePagination-toolbar': {
                  flexWrap: 'wrap',
                  justifyContent: { xs: 'center', sm: 'flex-end' },
                  gap: 1,
                },
              }}
            />
          </Paper>
        </Stack>
      ) : null}

      <CreateUserDialog
        open={dialog.type === 'create'}
        onClose={() => setDialog({ type: 'none' })}
        onCreated={(created) => closeWithNotice(`Created ${ROLE_LABELS[created.role].toLowerCase()} account "${created.username}".`)}
      />

      <ChangeRoleDialog
        user={dialog.type === 'role' ? dialog.user : null}
        onClose={() => setDialog({ type: 'none' })}
        onUpdated={(updated) => closeWithNotice(`Changed ${updated.username}'s role to ${ROLE_LABELS[updated.role]}.`)}
        onConflict={invalidateUsers}
      />

      <ResetPasswordDialog
        user={dialog.type === 'password' ? dialog.user : null}
        onClose={() => setDialog({ type: 'none' })}
        onReset={(resetTarget) => closeWithNotice(`Reset password for ${resetTarget.username} and ended active sessions.`)}
        onConflict={invalidateUsers}
      />

      <UserStatusDialog
        user={dialog.type === 'status' ? dialog.user : null}
        onClose={() => setDialog({ type: 'none' })}
        onUpdated={(updated) =>
          closeWithNotice(updated.status === 'BLOCKED' ? `Blocked ${updated.username}.` : `Unblocked ${updated.username}.`)
        }
        onConflict={invalidateUsers}
      />
    </>
  )
}
