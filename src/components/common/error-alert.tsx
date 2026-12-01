import { Alert, Button, Typography } from '@mui/material'
import { ApiError } from '../../lib/api-client'

export function ErrorAlert({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  if (!error) return null
  const message = error instanceof Error ? error.message : 'Something went wrong. Please try again.'
  const requestId = error instanceof ApiError ? error.requestId : undefined
  return (
    <Alert
      severity="error"
      role="alert"
      action={
        onRetry && (
          <Button color="inherit" size="small" onClick={onRetry}>
            Try again
          </Button>
        )
      }
    >
      {message}
      {requestId && (
        <Typography component="span" sx={{ display: 'block', fontSize: 12, opacity: 0.7, mt: 0.5 }}>
          Reference: {requestId}
        </Typography>
      )}
    </Alert>
  )
}
