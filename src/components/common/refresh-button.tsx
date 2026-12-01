import { Button } from '@mui/material'
import { RefreshIcon } from './icons'

export function RefreshButton({ onClick, refreshing }: { onClick: () => void; refreshing: boolean }) {
  return (
    <Button variant="outlined" startIcon={<RefreshIcon />} onClick={onClick} disabled={refreshing}>
      Refresh
    </Button>
  )
}
