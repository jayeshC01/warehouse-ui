import { MenuItem, TextField } from '@mui/material'
import { type FormEvent, useState } from 'react'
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
import { FormDialog, FormDialogBody } from '../common/form-dialog'
import { PasswordField } from '../common/form-field'
import { LockIcon } from '../common/icons'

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
    <FormDialog open={Boolean(user)} onClose={onClose}>
      {user && <ChangeRoleForm key={`${user.id}-${user.version}`} user={user} onClose={onClose} onUpdated={onUpdated} onConflict={onConflict} />}
    </FormDialog>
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
    <FormDialogBody
      title={`Change role for ${user.username}`}
      confirmLabel="Save role"
      description={
        <>
          Current role: <strong>{ROLE_LABELS[user.role]}</strong>. Changes apply immediately on the user&apos;s next request.
        </>
      }
      submitting={submitting}
      error={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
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
    </FormDialogBody>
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
    <FormDialog open={Boolean(user)} onClose={onClose}>
      {user && <ResetPasswordForm key={`${user.id}-${user.version}`} user={user} onClose={onClose} onReset={onReset} onConflict={onConflict} />}
    </FormDialog>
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
    <FormDialogBody
      title={`Reset password for ${user.username}`}
      confirmLabel="Reset password"
      description={`Ends all active sessions for ${user.username}.`}
      submitting={submitting}
      error={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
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
    </FormDialogBody>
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
    <FormDialog open={Boolean(user)} onClose={onClose}>
      {user && <UserStatusForm key={`${user.id}-${user.version}`} user={user} onClose={onClose} onUpdated={onUpdated} onConflict={onConflict} />}
    </FormDialog>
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
    <FormDialogBody
      title={willBlock ? `Block ${user.username}?` : `Unblock ${user.username}?`}
      confirmLabel={willBlock ? 'Block user' : 'Unblock user'}
      confirmColor={willBlock ? 'error' : 'primary'}
      description={
        willBlock
          ? `Blocking signs ${user.username} out immediately and prevents sign-in until unblocked. Past pallet records keep their username.`
          : `Restores sign-in access for ${user.username} with their ${ROLE_LABELS[user.role]} role.`
      }
      submitting={submitting}
      error={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    />
  )
}
