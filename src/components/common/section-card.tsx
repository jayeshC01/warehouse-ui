import { type Breakpoint, Paper, type PaperProps, Typography } from '@mui/material'

type SectionCardProps = Omit<PaperProps, 'title'> & {
  title?: string
  subtitle?: string
  padding?: number | Partial<Record<Breakpoint, number>>
}

export function SectionCard({ title, subtitle, padding = { xs: 2, sm: 3 }, children, sx, ...rest }: SectionCardProps) {
  return (
    <Paper
      elevation={0}
      {...rest}
      sx={[{ p: padding, border: '1px solid', borderColor: 'divider' }, ...(Array.isArray(sx) ? sx : [sx])]}
    >
      {title && (
        <Typography variant="h6" component="h2">
          {title}
        </Typography>
      )}
      {subtitle && (
        <Typography color="text.secondary" sx={{ fontSize: 13, mt: 0.5, mb: 2 }}>
          {subtitle}
        </Typography>
      )}
      {children}
    </Paper>
  )
}
