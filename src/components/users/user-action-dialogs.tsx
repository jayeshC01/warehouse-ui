import { Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { type FormEvent, type ReactNode, useState } from 'react'
import { ApiError } from '../../lib/api-client'
import { ROLE_LABELS } from '../../lib/use-auth'
import {
  ASSIGNABLE_ROLES,
  type AssignableRole,
  changeUserRole,
  type ManagedUser,
  resetUserPassword,
  setUserBlocked,
  validatePassword,
} from '../../lib/users-api'
import { ErrorAlert } from '../common/error-alert'
import { PasswordField } from '../common/form-field'
import { LockIcon } from '../common/icons'

type ActionShellProps = {
  title: string
  confirmLabel: string
  confirmColor?: 'primary' | 'error' | 'success'
  submitting: boolean
  error: unknown
  onClose: () => void
  onSubmit: (event: FormEvent) => void
  children: ReactNode
}

function ActionDialogShell({
  title,
  confirmLabel,
  confirmColor = 'primary',
  submitting,
  error,
  onClose,
  onSubmit,
  children,
}: ActionShellProps) {
  return (
    <form noValidate onSubmit={onSubmit}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          <ErrorAlert error={error} />
          {children}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" color={confirmColor} loading={submitting}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </form>
  )
}

function useVersionedAction(onConflict: () => void) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function run(action: () => Promise<void>) {
    setError(null)
    setSubmitting(true)
    try {
      await action()
    } catch (e) {
      setError(e)
      if (e instanceof ApiError && e.status === 409) {
        onConflict()
      }
    } finally {
      setSubmitting(false)
    }
  }

  return { submitting, error, run }
}

export function ChangeRoleDialog({
  user,
  onClose,
  onUpdated,
  onConflict,
}: {
  user: ManagedUser | null
  onClose: () => void
  onUpdated: (user: ManagedUser) => void
  onConflict: () => void
}) {
  return (
    <Dialog open={Boolean(user)} onClose={onClose} fullWidth maxWidth="xs">
      {user && <ChangeRoleForm key={`${user.id}-${user.version}`} user={user} onClose={onClose} onUpdated={onUpdated} onConflict={onConflict} />}
    </Dialog>
  )
}

function ChangeRoleForm({
  user,
  onClose,
  onUpdated,
  onConflict,
}: {
  user: ManagedUser
  onClose: () => void
  onUpdated: (user: ManagedUser) => void
  onConflict: () => void
}) {
  const initialRole: AssignableRole = user.role === 'AUDITOR' ? 'AUDITOR' : 'TECHNICIAN'
  const [role, setRole] = useState<AssignableRole>(initialRole)
  const { submitting, error, run } = useVersionedAction(onConflict)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const updated = await changeUserRole(user.id, role, user.version)
      onUpdated(updated)
    })
  }

  return (
    <ActionDialogShell
      title={`Change role for ${user.username}`}
      confirmLabel="Save role"
      submitting={submitting}
      error={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <Typography color="text.secondary" sx={{ fontSize: 14 }}>
        Current role: <strong>{ROLE_LABELS[user.role]}</strong>. Changes apply immediately on the user&apos;s next request.
      </Typography>
      <TextField
        select
        label="New role"
        name="role"
        value={role}
        onChange={(e) => setRole(e.target.value as AssignableRole)}
        fullWidth
        disabled={submitting}
      >
        {ASSIGNABLE_ROLES.map((item) => (
          <MenuItem key={item.value} value={item.value}>
            {item.label}
          </MenuItem>
        ))}
      </TextField>
    </ActionDialogShell>
  )
}

export function ResetPasswordDialog({
  user,
  onClose,
  onReset,
  onConflict,
}: {
  user: ManagedUser | null
  onClose: () => void
  onReset: (user: ManagedUser) => void
  onConflict: () => void
}) {
  return (
    <Dialog open={Boolean(user)} onClose={onClose} fullWidth maxWidth="xs">
      {user && <ResetPasswordForm key={`${user.id}-${user.version}`} user={user} onClose={onClose} onReset={onReset} onConflict={onConflict} />}
    </Dialog>
  )
}

function ResetPasswordForm({
  user,
  onClose,
  onReset,
  onConflict,
}: {
  user: ManagedUser
  onClose: () => void
  onReset: (user: ManagedUser) => void
  onConflict: () => void
}) {
  const [password, setPassword] = useState('')
  const [fieldError, setFieldError] = useState<string | undefined>(undefined)
  const { submitting, error, run } = useVersionedAction(onConflict)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const validationError = validatePassword(password)
    setFieldError(validationError)
    if (validationError) return

    void run(async () => {
      await resetUserPassword(user.id, password, user.version)
      onReset(user)
    })
  }

  return (
    <ActionDialogShell
      title={`Reset password for ${user.username}`}
      confirmLabel="Reset password"
      submitting={submitting}
      error={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <Typography color="text.secondary" sx={{ fontSize: 14 }}>
        Ends all active sessions for {user.username}.
      </Typography>
      <PasswordField
        label="New password"
        name="password"
        value={password}
        onChange={setPassword}
        error={fieldError}
        helperText="12–128 characters, no spaces."
        autoComplete="new-password"
        autoFocus
        required
        maxLength={128}
        disabled={submitting}
        startIcon={<LockIcon fontSize="small" />}
      />
    </ActionDialogShell>
  )
}

export function UserStatusDialog({
  user,
  onClose,
  onUpdated,
  onConflict,
}: {
  user: ManagedUser | null
  onClose: () => void
  onUpdated: (user: ManagedUser) => void
  onConflict: () => void
}) {
  return (
    <Dialog open={Boolean(user)} onClose={onClose} fullWidth maxWidth="xs">
      {user && <UserStatusForm key={`${user.id}-${user.version}`} user={user} onClose={onClose} onUpdated={onUpdated} onConflict={onConflict} />}
    </Dialog>
  )
}

function UserStatusForm({
  user,
  onClose,
  onUpdated,
  onConflict,
}: {
  user: ManagedUser
  onClose: () => void
  onUpdated: (user: ManagedUser) => void
  onConflict: () => void
}) {
  const willBlock = user.status === 'ACTIVE'
  const { submitting, error, run } = useVersionedAction(onConflict)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const updated = await setUserBlocked(user.id, willBlock, user.version)
      onUpdated(updated)
    })
  }

  return (
    <ActionDialogShell
      title={willBlock ? `Block ${user.username}?` : `Unblock ${user.username}?`}
      confirmLabel={willBlock ? 'Block user' : 'Unblock user'}
      confirmColor={willBlock ? 'error' : 'primary'}
      submitting={submitting}
      error={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
      <Typography color="text.secondary" sx={{ fontSize: 14, lineHeight: 1.6 }}>
        {willBlock
          ? `Blocking signs ${user.username} out immediately and prevents sign-in until unblocked. Past pallet records keep their username.`
          : `Restores sign-in access for ${user.username} with their ${ROLE_LABELS[user.role]} role.`}
      </Typography>
    </ActionDialogShell>
  )
}
