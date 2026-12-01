import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, Typography } from '@mui/material'
import type { FormEvent, ReactNode } from 'react'
import { ErrorAlert } from './error-alert'

/** Mounts its form only while open, so every opening starts with fresh state. */
export function FormDialog({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {open && children}
    </Dialog>
  )
}

type FormDialogBodyProps = {
  title: string
  description?: ReactNode
  confirmLabel: string
  confirmColor?: 'primary' | 'error' | 'success'
  confirmDisabled?: boolean
  submitting: boolean
  error: unknown
  onClose: () => void
  onSubmit: (event: FormEvent) => void
  children?: ReactNode
}

export function FormDialogBody({
  title,
  description,
  confirmLabel,
  confirmColor = 'primary',
  confirmDisabled = false,
  submitting,
  error,
  onClose,
  onSubmit,
  children,
}: FormDialogBodyProps) {
  return (
    <form noValidate onSubmit={onSubmit}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 0.5 }}>
          {description && (
            <Typography color="text.secondary" sx={{ fontSize: 14, lineHeight: 1.6 }}>
              {description}
            </Typography>
          )}
          <ErrorAlert error={error} />
          {children}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" color={confirmColor} loading={submitting} disabled={confirmDisabled}>
          {confirmLabel}
        </Button>
      </DialogActions>
    </form>
  )
}
