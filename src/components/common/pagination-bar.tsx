import { Paper, TablePagination } from '@mui/material'

type PaginationBarProps = {
  count: number
  page: number
  size: number
  onPageChange: (page: number) => void
  onSizeChange: (size: number) => void
}

export function PaginationBar({ count, page, size, onPageChange, onSizeChange }: PaginationBarProps) {
  return (
    <Paper elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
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
    </Paper>
  )
}
