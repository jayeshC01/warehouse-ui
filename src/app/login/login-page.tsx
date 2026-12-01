import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material'
import { type FormEvent, useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { BrandLogo } from '../../components/common/brand-logo'
import { ErrorAlert } from '../../components/common/error-alert'
import { FormField, PasswordField } from '../../components/common/form-field'
import { LockIcon, UserIcon } from '../../components/common/icons'
import { FloorPreview } from '../../components/login/floor-preview'
import { brandGradient } from '../../lib/theme'
import { useAuth } from '../../lib/use-auth'

type FieldErrors = { username?: string; password?: string }

export function LoginPage() {
  const { user, notice, login } = useAuth()
  const location = useLocation()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<unknown>(null)
  const [submitting, setSubmitting] = useState(false)

  if (user) {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from && from !== '/login' ? from : '/'} replace />
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const errors: FieldErrors = {}
    if (!username.trim()) errors.username = 'Enter your username.'
    if (!password) errors.password = 'Enter your password.'
    setFieldErrors(errors)
    if (errors.username || errors.password) return

    setError(null)
    setSubmitting(true)
    try {
      await login(username.trim(), password)
    } catch (e) {
      setError(e)
      setPassword('')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100dvh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.1fr 1fr' },
        background: { xs: brandGradient, md: 'none' },
      }}
    >
      <Box
        component="aside"
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: { md: 6, lg: 8 },
          background: brandGradient,
          position: 'relative',
          overflow: 'hidden',
          '&::before': {
            content: '""',
            position: 'absolute',
            width: 520,
            height: 520,
            top: -180,
            right: -160,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(59,91,219,0.45) 0%, transparent 70%)',
          },
        }}
      >
        <Box sx={{ position: 'relative' }}>
          <BrandLogo inverted />
        </Box>
        <Stack spacing={4} sx={{ position: 'relative', maxWidth: 440 }}>
          <Box>
            <Typography variant="h4" sx={{ color: '#fff', fontSize: { md: 34, lg: 40 }, lineHeight: 1.15 }}>
              Every pallet,
              <br />
              in its place.
            </Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.7)', mt: 2, fontSize: 16, lineHeight: 1.6 }}>
              Watch the floor live, load and unload through A1, and check occupancy history.
            </Typography>
          </Box>
          <FloorPreview />
        </Stack>
        <Typography sx={{ position: 'relative', color: 'rgba(255,255,255,0.45)', fontSize: 13 }}>
          5 × 5 floor · 24 storage locations · 1 shuttle
        </Typography>
      </Box>

      <Box
        component="main"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 2,
          py: { xs: 4, md: 6 },
          bgcolor: { md: 'background.default' },
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 420 }}>
          <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'center', mb: 3 }}>
            <BrandLogo inverted />
          </Box>
          <Paper
            elevation={0}
            sx={{
              p: { xs: 3, sm: 4.5 },
              border: { md: '1px solid' },
              borderColor: { md: 'divider' },
              boxShadow: { xs: '0 24px 48px rgba(2,6,23,0.35)', md: '0 12px 32px rgba(15,23,42,0.06)' },
            }}
          >
            <Typography variant="h5" component="h1">
              Sign in
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 0.5, mb: 3 }}>
              Use the account your admin gave you.
            </Typography>

            <Stack component="form" spacing={2.25} noValidate onSubmit={handleSubmit}>
              {notice && !error && <Alert severity="info">{notice}</Alert>}
              <ErrorAlert error={error} />
              <FormField
                label="Username"
                name="username"
                value={username}
                onChange={setUsername}
                error={fieldErrors.username}
                autoComplete="username"
                autoFocus
                maxLength={150}
                startIcon={<UserIcon fontSize="small" />}
              />
              <PasswordField
                label="Password"
                name="password"
                value={password}
                onChange={setPassword}
                error={fieldErrors.password}
                autoComplete="current-password"
                maxLength={128}
                startIcon={<LockIcon fontSize="small" />}
              />
              <Button type="submit" variant="contained" size="large" fullWidth loading={submitting}>
                Sign in
              </Button>
            </Stack>
          </Paper>
          <Typography
            sx={{ textAlign: 'center', mt: 3, fontSize: 13, color: { xs: 'rgba(255,255,255,0.6)', md: 'text.secondary' } }}
          >
            Need an account or a password reset? Ask your admin.
          </Typography>
        </Box>
      </Box>
    </Box>
  )
}
