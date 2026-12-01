import { Alert, Box, Button, Chip, Divider, IconButton, Paper, Stack, Typography } from '@mui/material'
import { useState } from 'react'
import { formatWarehouseTime } from '../../lib/format'
import { floorColors } from '../../lib/theme'
import type { LocationCell } from '../../lib/warehouse-api'
import { ErrorAlert } from '../common/error-alert'
import { CloseIcon, PlusIcon } from '../common/icons'

type LocationDetailsProps = {
  location: LocationCell | null
  canOperate: boolean
  onRequestLoad: (code: string) => void
  onUnload: (location: LocationCell) => Promise<void>
  unloading: boolean
  unloadError: unknown
  onClose?: () => void
  embedded?: boolean
}

export function LocationDetails({
  location,
  canOperate,
  onRequestLoad,
  onUnload,
  unloading,
  unloadError,
  onClose,
  embedded = false,
}: LocationDetailsProps) {
  const [confirmTarget, setConfirmTarget] = useState<{ code: string; palletId: string } | null>(null)

  const content = (() => {
    if (!location) {
      return (
        <Box sx={{ py: 4, textAlign: 'center' }}>
          <Typography variant="h6">Select a location</Typography>
          <Typography color="text.secondary" sx={{ mt: 0.75, fontSize: 14 }}>
            Choose any cell on the 5 × 5 floor to inspect its status or pallet details.
          </Typography>
        </Box>
      )
    }

    if (location.type === 'TRANSFER') {
      return (
        <Stack spacing={2}>
          <HeaderRow code={location.code} chipLabel="Transfer point" chipBg={floorColors.transferSoft} chipColor="#92400e" onClose={onClose} />
          <Typography color="text.secondary" sx={{ fontSize: 14, lineHeight: 1.6 }}>
            A1 is the warehouse entry and exit point. Loaded pallets enter through A1 into a storage cell, and unloaded
            pallets leave stock through A1.
          </Typography>
        </Stack>
      )
    }

    if (!location.occupied || !location.pallet) {
      return (
        <Stack spacing={2.5}>
          <HeaderRow code={location.code} chipLabel="Free" chipBg={floorColors.freeSoft} chipColor="#166534" onClose={onClose} />
          <Typography color="text.secondary" sx={{ fontSize: 14, lineHeight: 1.6 }}>
            This storage location is empty and ready to receive a pallet transferred from A1.
          </Typography>
          {canOperate ? (
            <Button variant="contained" startIcon={<PlusIcon />} onClick={() => onRequestLoad(location.code)}>
              Load into {location.code}
            </Button>
          ) : (
            <Typography color="text.secondary" sx={{ fontSize: 13 }}>
              Read-only view. Technicians and admins can load pallets into free locations.
            </Typography>
          )}
        </Stack>
      )
    }

    const { pallet } = location
    const isConfirming = confirmTarget?.code === location.code && confirmTarget.palletId === pallet.id

    return (
      <Stack spacing={2}>
        <HeaderRow code={location.code} chipLabel="Occupied" chipBg={floorColors.occupiedSoft} chipColor="#991b1b" onClose={onClose} />

        <Box>
          <Typography variant="h6" component="h2">
            {pallet.palletNumber}
          </Typography>
          <Typography color="text.secondary" sx={{ fontSize: 14, mt: 0.25 }}>
            {pallet.productName}
          </Typography>
        </Box>

        <Divider />

        <Stack component="dl" spacing={1.25} sx={{ m: 0 }}>
          <DetailRow label="Barcode" value={pallet.barcode} monospace />
          <DetailRow label="Quantity" value={pallet.quantity.toLocaleString('en-IN')} />
          <DetailRow label="Location" value={pallet.locationCode} />
          <DetailRow label="Loaded by" value={pallet.loadedBy} />
          <DetailRow label="Loaded at" value={formatWarehouseTime(pallet.loadedAt)} />
        </Stack>

        <ErrorAlert error={unloadError} />

        {canOperate &&
          (isConfirming ? (
            <Alert
              severity="warning"
              sx={{ '& .MuiAlert-message': { width: '100%' } }}
            >
              <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
                Unload {pallet.palletNumber} from {location.code}?
              </Typography>
              <Typography sx={{ fontSize: 13, mt: 0.5, mb: 1.5 }}>
                The shuttle will return it to A1 and remove it from stock.
              </Typography>
              <Stack direction="row" spacing={1}>
                <Button
                  variant="contained"
                  color="error"
                  size="small"
                  loading={unloading}
                  onClick={() => onUnload(location)}
                >
                  Confirm unload
                </Button>
                <Button
                  variant="outlined"
                  color="inherit"
                  size="small"
                  disabled={unloading}
                  onClick={() => setConfirmTarget(null)}
                >
                  Cancel
                </Button>
              </Stack>
            </Alert>
          ) : (
            <Button
              variant="outlined"
              color="error"
              onClick={() => setConfirmTarget({ code: location.code, palletId: pallet.id })}
            >
              Unload pallet
            </Button>
          ))}
      </Stack>
    )
  })()

  if (embedded) return content

  return (
    <Paper elevation={0} sx={{ p: 3, border: '1px solid', borderColor: 'divider' }}>
      {content}
    </Paper>
  )
}

function HeaderRow({
  code,
  chipLabel,
  chipBg,
  chipColor,
  onClose,
}: {
  code: string
  chipLabel: string
  chipBg: string
  chipColor: string
  onClose?: () => void
}) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography sx={{ fontSize: 18, fontWeight: 700 }}>{code}</Typography>
        <Chip label={chipLabel} size="small" sx={{ bgcolor: chipBg, color: chipColor, fontWeight: 600 }} />
      </Box>
      {onClose && (
        <IconButton aria-label="Close details" size="small" onClick={onClose}>
          <CloseIcon fontSize="small" />
        </IconButton>
      )}
    </Box>
  )
}

function DetailRow({ label, value, monospace = false }: { label: string; value: string; monospace?: boolean }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 2 }}>
      <Typography component="dt" sx={{ fontSize: 13, color: 'text.secondary', flexShrink: 0 }}>
        {label}
      </Typography>
      <Typography
        component="dd"
        sx={{
          m: 0,
          fontSize: 14,
          fontWeight: 500,
          textAlign: 'right',
          wordBreak: 'break-word',
          fontFamily: monospace ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : undefined,
        }}
      >
        {value}
      </Typography>
    </Box>
  )
}
