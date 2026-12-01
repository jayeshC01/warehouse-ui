import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { type FormEvent, useRef, useState } from 'react'
import { ApiError, newIdempotencyKey } from '../../lib/api-client'
import { loadPallet, type LocationCell } from '../../lib/warehouse-api'
import { ErrorAlert } from '../common/error-alert'
import { FormField } from '../common/form-field'

type LoadPalletDialogProps = {
  open: boolean
  locations: LocationCell[]
  initialLocation?: string
  onClose: () => void
  onLoaded: (location: LocationCell) => void
  onConflict: () => void
}

type FieldErrors = {
  palletNumber?: string
  barcode?: string
  productName?: string
  quantity?: string
  destination?: string
}

const PALLET_NUMBER_RE = /^[A-Za-z0-9-]+$/
const BARCODE_RE = /^[A-Za-z0-9]+$/

function isSingleLineText(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code < 32 || code === 127) return false
  }
  return true
}

export function LoadPalletDialog({ open, locations, initialLocation, onClose, onLoaded, onConflict }: LoadPalletDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      {open && (
        <LoadPalletForm
          locations={locations}
          initialLocation={initialLocation}
          onClose={onClose}
          onLoaded={onLoaded}
          onConflict={onConflict}
        />
      )}
    </Dialog>
  )
}

function LoadPalletForm({
  locations,
  initialLocation,
  onClose,
  onLoaded,
  onConflict,
}: Omit<LoadPalletDialogProps, 'open'>) {
  const storageLocations = locations
    .filter((loc) => loc.type === 'STORAGE')
    .toSorted((a, b) => a.code.localeCompare(b.code))
  const hasFreeLocation = storageLocations.some((loc) => !loc.occupied)
  const validInitial = storageLocations.find((loc) => loc.code === initialLocation && !loc.occupied)?.code ?? ''

  const [palletNumber, setPalletNumber] = useState('')
  const [barcode, setBarcode] = useState('')
  const [productName, setProductName] = useState('')
  const [quantity, setQuantity] = useState('')
  const [destination, setDestination] = useState(validInitial)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState<unknown>(null)
  const [submitting, setSubmitting] = useState(false)
  const idempotencyKeyRef = useRef(newIdempotencyKey())

  function resetKey() {
    idempotencyKeyRef.current = newIdempotencyKey()
  }

  function validate(): FieldErrors {
    const errors: FieldErrors = {}
    const trimmedNumber = palletNumber.trim()
    const trimmedBarcode = barcode.trim()
    const trimmedProduct = productName.trim()
    const trimmedQty = quantity.trim()
    const parsedQty = Number(trimmedQty)

    if (!trimmedNumber || trimmedNumber.length > 30 || !PALLET_NUMBER_RE.test(trimmedNumber)) {
      errors.palletNumber = "Enter 1–30 letters, digits or '-'."
    }
    if (trimmedBarcode.length < 4 || trimmedBarcode.length > 64 || !BARCODE_RE.test(trimmedBarcode)) {
      errors.barcode = 'Enter 4–64 letters and digits only.'
    }
    if (!trimmedProduct || trimmedProduct.length > 200 || !isSingleLineText(trimmedProduct)) {
      errors.productName = 'Enter a single-line product name (1–200 characters).'
    }
    if (!/^\d+$/.test(trimmedQty) || parsedQty < 1 || parsedQty > 100_000) {
      errors.quantity = 'Enter a whole number from 1 to 100,000.'
    }
    if (!destination) {
      errors.destination = 'Choose a free storage location.'
    }
    return errors
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const errors = validate()
    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    setError(null)
    setSubmitting(true)
    try {
      const updated = await loadPallet(
        destination,
        {
          palletNumber: palletNumber.trim().toUpperCase(),
          barcode: barcode.trim().toUpperCase(),
          productName: productName.trim(),
          quantity: Number(quantity),
        },
        idempotencyKeyRef.current,
      )
      onLoaded(updated)
    } catch (e) {
      setError(e)
      if (e instanceof ApiError && e.status === 409) {
        onConflict()
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <DialogTitle>Load pallet</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary" sx={{ fontSize: 14, mb: 2 }}>
          Palletises at A1 and transfers immediately to the selected storage location.
        </Typography>

        <Stack spacing={2}>
          {!hasFreeLocation && <Alert severity="warning">All 24 storage locations are currently occupied.</Alert>}
          <ErrorAlert error={error} />

          <FormField
            label="Pallet number"
            name="palletNumber"
            value={palletNumber}
            onChange={(value) => {
              setPalletNumber(value)
              resetKey()
            }}
            error={fieldErrors.palletNumber}
            required
            autoFocus
            maxLength={30}
            disabled={submitting}
          />
          <FormField
            label="Barcode"
            name="barcode"
            value={barcode}
            onChange={(value) => {
              setBarcode(value)
              resetKey()
            }}
            error={fieldErrors.barcode}
            required
            maxLength={64}
            disabled={submitting}
          />
          <FormField
            label="Product name"
            name="productName"
            value={productName}
            onChange={(value) => {
              setProductName(value)
              resetKey()
            }}
            error={fieldErrors.productName}
            required
            maxLength={200}
            disabled={submitting}
          />
          <FormField
            label="Quantity"
            name="quantity"
            type="number"
            value={quantity}
            onChange={(value) => {
              setQuantity(value)
              resetKey()
            }}
            error={fieldErrors.quantity}
            required
            disabled={submitting}
          />
          <TextField
            select
            label="Destination location"
            name="destination"
            value={destination}
            onChange={(e) => {
              setDestination(e.target.value)
              resetKey()
            }}
            error={Boolean(fieldErrors.destination)}
            helperText={fieldErrors.destination}
            required
            fullWidth
            disabled={submitting || !hasFreeLocation}
          >
            {storageLocations.map((loc) => (
              <MenuItem key={loc.code} value={loc.code} disabled={loc.occupied}>
                {loc.code} — {loc.occupied ? `Occupied (${loc.pallet?.palletNumber ?? 'in stock'})` : 'Free'}
              </MenuItem>
            ))}
          </TextField>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" loading={submitting} disabled={!hasFreeLocation}>
          Load pallet
        </Button>
      </DialogActions>
    </form>
  )
}
