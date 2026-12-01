import { createTheme } from '@mui/material'

export const floorColors = {
  free: '#16a34a',
  freeSoft: '#dcfce7',
  occupied: '#dc2626',
  occupiedSoft: '#fee2e2',
  transfer: '#d97706',
  transferSoft: '#fef3c7',
}

export const brandGradient = 'linear-gradient(145deg, #0b1630 0%, #13285a 55%, #1e3a8a 100%)'

export const theme = createTheme({
  palette: {
    primary: { main: '#1e40af', dark: '#1e3a8a', light: '#3b5bdb' },
    secondary: { main: floorColors.transfer },
    success: { main: floorColors.free },
    error: { main: floorColors.occupied },
    background: { default: '#f3f5f9', paper: '#ffffff' },
    text: { primary: '#0f172a', secondary: '#55607a' },
    divider: '#e3e8f0',
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    h4: { fontWeight: 700, letterSpacing: '-0.02em' },
    h5: { fontWeight: 700, letterSpacing: '-0.01em' },
    h6: { fontWeight: 600 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { sizeLarge: { minHeight: 48, fontSize: '1rem' } },
    },
    MuiOutlinedInput: {
      styleOverrides: { root: { backgroundColor: '#fff' } },
    },
    MuiPaper: {
      styleOverrides: { rounded: { borderRadius: 16 } },
    },
    MuiAlert: {
      styleOverrides: { root: { borderRadius: 10 } },
    },
  },
})

export type StatusTone = 'success' | 'danger' | 'warning' | 'info' | 'neutral'

export const statusTones: Record<StatusTone, { bg: string; color: string }> = {
  success: { bg: floorColors.freeSoft, color: '#166534' },
  danger: { bg: floorColors.occupiedSoft, color: '#991b1b' },
  warning: { bg: floorColors.transferSoft, color: '#92400e' },
  info: { bg: 'rgba(30,64,175,0.1)', color: '#1e40af' },
  neutral: { bg: '#e2e8f0', color: '#475569' },
}
