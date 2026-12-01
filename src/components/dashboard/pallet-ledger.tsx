import {
  Box,
  Chip,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { fetchPallets, PALLETS_QUERY_KEY } from '../../lib/dashboard-api'
import { formatWarehouseTime } from '../../lib/format'
import { floorColors } from '../../lib/theme'
import type { Pallet, PalletStatus } from '../../lib/warehouse-api'
import { ErrorAlert } from '../common/error-alert'
import { CloseIcon, SearchIcon } from '../common/icons'
import { PageLoader } from '../common/page-loader'
import { PaginationBar } from '../common/pagination-bar'

type StatusFilter = 'ALL' | PalletStatus

function PalletStatusChip({ status }: { status: PalletStatus }) {
  const inStock = status === 'IN_STOCK'
  return (
    <Chip
      label={inStock ? 'In stock' : 'Unloaded'}
      size="small"
      sx={{
        fontWeight: 600,
        bgcolor: inStock ? floorColors.freeSoft : '#e2e8f0',
        color: inStock ? '#166534' : '#475569',
      }}
    />
  )
}

function MovementCell({ by, at }: { by: string | null; at: string | null }) {
  if (!by || !at) return <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>—</Typography>
  return (
    <Box>
      <Typography sx={{ fontSize: 13, fontWeight: 500 }}>{by}</Typography>
      <Typography sx={{ fontSize: 12, color: 'text.secondary' }}>{formatWarehouseTime(at)}</Typography>
    </Box>
  )
}

export function PalletLedger() {
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true })

  const [status, setStatus] = useState<StatusFilter>('ALL')
  const [searchInput, setSearchInput] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim())
      setPage(0)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  const palletsQuery = useQuery({
    queryKey: [...PALLETS_QUERY_KEY, page, size, status, debouncedSearch],
    queryFn: () =>
      fetchPallets({
        page,
        size,
        status: status === 'ALL' ? undefined : status,
        search: debouncedSearch,
      }),
    placeholderData: keepPreviousData,
  })

  const data = palletsQuery.data
  const pallets = data?.content ?? []

  return (
    <Stack spacing={2}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: { xs: 'stretch', md: 'center' },
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h6" component="h2">
            Pallet search and history
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: 13 }}>
            {data ? `${data.totalElements} matching records` : 'Search by pallet number, barcode or product.'}
          </Typography>
        </Box>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { xs: 'stretch', sm: 'center' } }}>
          <TextField
            size="small"
            label="Search pallets"
            placeholder="Number, barcode or product"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            sx={{ minWidth: { sm: 260 } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start" sx={{ color: 'text.secondary' }}>
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: searchInput && (
                  <InputAdornment position="end">
                    <IconButton aria-label="Clear search" size="small" onClick={() => setSearchInput('')}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ),
              },
            }}
          />

          <ToggleButtonGroup
            exclusive
            size="small"
            aria-label="Pallet status filter"
            value={status}
            onChange={(_, next: StatusFilter | null) => {
              if (!next) return
              setStatus(next)
              setPage(0)
            }}
          >
            <ToggleButton value="ALL">All</ToggleButton>
            <ToggleButton value="IN_STOCK">In stock</ToggleButton>
            <ToggleButton value="UNLOADED">Unloaded</ToggleButton>
          </ToggleButtonGroup>
        </Stack>
      </Box>

      {palletsQuery.isLoading ? (
        <PageLoader fullScreen={false} />
      ) : palletsQuery.isError && !data ? (
        <ErrorAlert error={palletsQuery.error} onRetry={() => palletsQuery.refetch()} />
      ) : data ? (
        <>
          {palletsQuery.isError && <ErrorAlert error={palletsQuery.error} onRetry={() => palletsQuery.refetch()} />}

          {pallets.length === 0 ? (
            <Paper elevation={0} sx={{ p: 4, textAlign: 'center', border: '1px solid', borderColor: 'divider' }}>
              <Typography color="text.secondary">No pallets match your current search or filter.</Typography>
            </Paper>
          ) : isDesktop ? (
            <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid', borderColor: 'divider' }}>
              <Table aria-label="Pallets">
                <TableHead>
                  <TableRow>
                    <TableCell>Pallet</TableCell>
                    <TableCell>Product</TableCell>
                    <TableCell>Barcode</TableCell>
                    <TableCell align="right">Qty</TableCell>
                    <TableCell>Location</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Loaded</TableCell>
                    <TableCell>Unloaded</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {pallets.map((p: Pallet) => (
                    <TableRow key={p.id} data-pallet={p.palletNumber}>
                      <TableCell sx={{ fontWeight: 600 }}>{p.palletNumber}</TableCell>
                      <TableCell>{p.productName}</TableCell>
                      <TableCell sx={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 13 }}>
                        {p.barcode}
                      </TableCell>
                      <TableCell align="right">{p.quantity.toLocaleString('en-IN')}</TableCell>
                      <TableCell sx={{ fontWeight: 600 }}>{p.locationCode}</TableCell>
                      <TableCell>
                        <PalletStatusChip status={p.status} />
                      </TableCell>
                      <TableCell>
                        <MovementCell by={p.loadedBy} at={p.loadedAt} />
                      </TableCell>
                      <TableCell>
                        <MovementCell by={p.unloadedBy} at={p.unloadedAt} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            <Stack spacing={1.5}>
              {pallets.map((p: Pallet) => (
                <Paper key={p.id} data-pallet={p.palletNumber} elevation={0} sx={{ p: 2, border: '1px solid', borderColor: 'divider' }}>
                  <Stack spacing={1}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                      <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{p.palletNumber}</Typography>
                      <PalletStatusChip status={p.status} />
                    </Box>
                    <Typography sx={{ fontSize: 14 }}>{p.productName}</Typography>
                    <Typography color="text.secondary" sx={{ fontSize: 13 }}>
                      Location {p.locationCode} · Qty {p.quantity.toLocaleString('en-IN')} · {p.barcode}
                    </Typography>
                    <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                      Loaded by {p.loadedBy} ({formatWarehouseTime(p.loadedAt)})
                    </Typography>
                    {p.unloadedBy && p.unloadedAt && (
                      <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                        Unloaded by {p.unloadedBy} ({formatWarehouseTime(p.unloadedAt)})
                      </Typography>
                    )}
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}

          <PaginationBar
            count={data.totalElements}
            page={page}
            size={size}
            onPageChange={setPage}
            onSizeChange={(nextSize) => {
              setSize(nextSize)
              setPage(0)
            }}
          />
        </>
      ) : null}
    </Stack>
  )
}
