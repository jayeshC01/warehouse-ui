import { Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { type FormEvent, useRef, useState } from 'react'
import { newIdempotencyKey } from '../../lib/api-client'
import {
  ASSIGNABLE_ROLES,
  type AssignableRole,
  createUser,
  type ManagedUser,
  validatePassword,
  validateUsername,
} from '../../lib/users-api'
import { ErrorAlert } from '../common/error-alert'
import { FormField, PasswordField } from '../common/form-field'
import { LockIcon, UserIcon } from '../common/icons'

type CreateUserDialogProps = {
  open: boolean
  onClose: () => void
  onCreated: (user: ManagedUser) => void
}

type FieldErrors = {
  username?: string
  password?: string
}

export function CreateUserDialog({ open, onClose, onCreated }: CreateUserDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {open && <CreateUserForm onClose={onClose} onCreated={onCreated} />}
    </Dialog>
  )
}

function CreateUserForm({ onClose, onCreated }: Omit<CreateUserDialogProps, 'open'>) {
  const [username, setUsername] = useState('')
  const [role, setRole] = useState<AssignableRole>('TECHNICIAN')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<unknown>(null)
  const [submitting, setSubmitting] = useState(false)
  const idempotencyKeyRef = useRef(newIdempotencyKey())

  function resetKey() {
    idempotencyKeyRef.current = newIdempotencyKey()
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const errors: FieldErrors = {
      username: validateUsername(username),
      password: validatePassword(password),
    }
    setFieldErrors(errors)
    if (errors.username || errors.password) return

    setError(null)
    setSubmitting(true)
    try {
      const created = await createUser(
        { username: username.trim(), password, role },
        idempotencyKeyRef.current,
      )
      onCreated(created)
    } catch (e) {
      setError(e)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <DialogTitle>Create user</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary" sx={{ fontSize: 14, mb: 2 }}>
          Create an auditor or technician account. Admin accounts cannot be added here.
        </Typography>
        <Stack spacing={2}>
          <ErrorAlert error={error} />
          <FormField
            label="Username"
            name="username"
            value={username}
            onChange={(value) => {
              setUsername(value)
              resetKey()
            }}
            error={fieldErrors.username}
            helperText="3–150 characters; letters, digits, '.', '_' or '-'."
            autoComplete="off"
            autoFocus
            required
            maxLength={150}
            disabled={submitting}
            startIcon={<UserIcon fontSize="small" />}
          />
          <TextField
            select
            label="Role"
            name="role"
            value={role}
            onChange={(e) => {
              setRole(e.target.value as AssignableRole)
              resetKey()
            }}
            fullWidth
            required
            disabled={submitting}
          >
            {ASSIGNABLE_ROLES.map((item) => (
              <MenuItem key={item.value} value={item.value}>
                {item.label}
              </MenuItem>
            ))}
          </TextField>
          <PasswordField
            label="Password"
            name="password"
            value={password}
            onChange={(value) => {
              setPassword(value)
              resetKey()
            }}
            error={fieldErrors.password}
            helperText="12–128 characters, no spaces."
            autoComplete="new-password"
            required
            maxLength={128}
            disabled={submitting}
            startIcon={<LockIcon fontSize="small" />}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={submitting}>
          Create user
        </Button>
      </DialogActions>
    </form>
  )
}
