import { MenuItem, TextField } from '@mui/material'
import { type FormEvent, useRef, useState } from 'react'
import { newIdempotencyKey } from '../../lib/api-client'
import {
  CREATABLE_ROLES,
  type CreatableRole,
  createUser,
  type ManagedUser,
  validatePassword,
  validateUsername,
} from '../../lib/users-api'
import { FormDialog, FormDialogBody } from '../common/form-dialog'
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
    <FormDialog open={open} onClose={onClose}>
      <CreateUserForm onClose={onClose} onCreated={onCreated} />
    </FormDialog>
  )
}

function CreateUserForm({ onClose, onCreated }: Omit<CreateUserDialogProps, 'open'>) {
  const [username, setUsername] = useState('')
  const [role, setRole] = useState<CreatableRole>('TECHNICIAN')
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
    <FormDialogBody
      title="Create user"
      description="Create an auditor, technician or admin account. Admin accounts can't be changed or blocked later."
      confirmLabel="Create user"
      submitting={submitting}
      error={error}
      onClose={onClose}
      onSubmit={handleSubmit}
    >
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
              setRole(e.target.value as CreatableRole)
              resetKey()
            }}
            fullWidth
            required
            disabled={submitting}
          >
            {CREATABLE_ROLES.map((item) => (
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
    </FormDialogBody>
  )
}
