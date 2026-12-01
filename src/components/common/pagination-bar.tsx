import { TablePagination } from '@mui/material'
import { SectionCard } from './section-card'

type PaginationBarProps = {
  count: number
  page: number
  size: number
  onPageChange: (page: number) => void
  onSizeChange: (size: number) => void
}

export function PaginationBar({ count, page, size, onPageChange, onSizeChange }: PaginationBarProps) {
  return (
    <SectionCard padding={0}>
      <TablePagination
        component="div"
        count={count}
        page={page}
        onPageChange={(_, nextPage) => onPageChange(nextPage)}
        rowsPerPage={size}
        onRowsPerPageChange={(e) => onSizeChange(Number(e.target.value))}
        rowsPerPageOptions={[10, 20, 50]}
        sx={{
          '& .MuiTablePagination-toolbar': {
            flexWrap: 'wrap',
            justifyContent: { xs: 'center', sm: 'flex-end' },
            gap: 1,
          },
        }}
      />
    </SectionCard>
  )
}
