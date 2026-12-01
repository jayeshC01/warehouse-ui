import { Chip } from '@mui/material'
import { type StatusTone, statusTones } from '../../lib/theme'

type StatusPillProps = {
  label: string
  tone: StatusTone
  size?: 'compact' | 'small' | 'medium'
}

export function StatusPill({ label, tone, size = 'small' }: StatusPillProps) {
  const { bg, color } = statusTones[tone]
  return (
    <Chip
      label={label}
      size={size === 'medium' ? 'medium' : 'small'}
      sx={{
        bgcolor: bg,
        color,
        fontWeight: 600,
        ...(size === 'compact' && { fontSize: 11, height: 22 }),
      }}
    />
  )
}
