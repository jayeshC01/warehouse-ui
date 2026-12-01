import { Alert, Box, Button, Drawer, useMediaQuery, useTheme } from '@mui/material'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { PlusIcon } from '../../components/common/icons'
import { PageHeader } from '../../components/common/page-header'
import { QueryContent } from '../../components/common/query-content'
import { RefreshButton } from '../../components/common/refresh-button'
import { FloorGrid } from '../../components/map/floor-grid'
import { LoadPalletDialog } from '../../components/map/load-pallet-dialog'
import { LocationDetails } from '../../components/map/location-details'
import { ApiError, newIdempotencyKey } from '../../lib/api-client'
import { STORAGE_CAPACITY } from '../../lib/floor'
import { useAuth } from '../../lib/use-auth'
import { fetchLocations, type LocationCell, LOCATIONS_QUERY_KEY, unloadPallet } from '../../lib/warehouse-api'

const POLL_INTERVAL_MS = 3_000

export function MapPage() {
  const { user } = useAuth()
  const theme = useTheme()
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true })
  // Side by side only on wide screens; on tablets the details sit below the grid
  const isWide = useMediaQuery(theme.breakpoints.up('lg'), { noSsr: true })
  const queryClient = useQueryClient()

  const canOperate = user?.role === 'ADMIN' || user?.role === 'TECHNICIAN'

  const [selectedCode, setSelectedCode] = useState<string | null>(null)
  const [mobileDetailsOpen, setMobileDetailsOpen] = useState(false)
  const [loadDialogOpen, setLoadDialogOpen] = useState(false)
  const [loadInitialLocation, setLoadInitialLocation] = useState<string | undefined>(undefined)
  const [unloading, setUnloading] = useState(false)
  const [unloadError, setUnloadError] = useState<unknown>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const unloadKeyRef = useRef<{ target: string; key: string } | null>(null)

  const locationsQuery = useQuery({
    queryKey: LOCATIONS_QUERY_KEY,
    queryFn: fetchLocations,
    refetchInterval: POLL_INTERVAL_MS,
  })

  const locations = locationsQuery.data ?? []
  const selectedLocation = locations.find((loc) => loc.code === selectedCode) ?? null
  const occupiedCount = locations.filter((loc) => loc.type === 'STORAGE' && loc.occupied).length
  const freeCount = STORAGE_CAPACITY - occupiedCount

  const subtitle = locationsQuery.data
    ? `Live view of the 5 × 5 floor · ${occupiedCount} of ${STORAGE_CAPACITY} occupied · ${freeCount} free`
    : 'Live view of the 5 × 5 floor.'

  function handleSelectLocation(code: string) {
    setSelectedCode(code)
    setUnloadError(null)
    if (!isDesktop) setMobileDetailsOpen(true)
  }

  function openLoadDialog(code?: string) {
    setSuccessMessage(null)
    setUnloadError(null)
    setMobileDetailsOpen(false)
    const fallbackCode = selectedLocation && selectedLocation.type === 'STORAGE' && !selectedLocation.occupied ? selectedLocation.code : undefined
    setLoadInitialLocation(code ?? fallbackCode)
    setLoadDialogOpen(true)
  }

  function refreshWarehouseQueries() {
    queryClient.invalidateQueries({ queryKey: LOCATIONS_QUERY_KEY })
    queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    queryClient.invalidateQueries({ queryKey: ['pallets'] })
  }

  function handleLoaded(updated: LocationCell) {
    queryClient.setQueryData<LocationCell[]>(LOCATIONS_QUERY_KEY, (prev) =>
      prev ? prev.map((loc) => (loc.code === updated.code ? updated : loc)) : prev,
    )
    refreshWarehouseQueries()
    setLoadDialogOpen(false)
    setSelectedCode(updated.code)
    setSuccessMessage(`Loaded ${updated.pallet?.palletNumber ?? 'pallet'} via A1 into ${updated.code}.`)
  }

  async function handleUnload(location: LocationCell) {
    if (!location.pallet) return
    const target = `${location.code}:${location.pallet.id}`
    if (unloadKeyRef.current?.target !== target) {
      unloadKeyRef.current = { target, key: newIdempotencyKey() }
    }
    setSuccessMessage(null)
    setUnloadError(null)
    setUnloading(true)
    try {
      const unloaded = await unloadPallet(location.code, location.pallet.id, unloadKeyRef.current.key)
      unloadKeyRef.current = null
      queryClient.setQueryData<LocationCell[]>(LOCATIONS_QUERY_KEY, (prev) =>
        prev ? prev.map((loc) => (loc.code === location.code ? { ...loc, occupied: false, pallet: null } : loc)) : prev,
      )
      refreshWarehouseQueries()
      setMobileDetailsOpen(false)
      setSuccessMessage(`Unloaded ${unloaded.palletNumber} from ${location.code} via A1.`)
    } catch (e) {
      setUnloadError(e)
      if (e instanceof ApiError && e.status === 409) {
        unloadKeyRef.current = null
        queryClient.invalidateQueries({ queryKey: LOCATIONS_QUERY_KEY })
      }
    } finally {
      setUnloading(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Warehouse map"
        subtitle={subtitle}
        actions={
          <>
            <RefreshButton onClick={() => locationsQuery.refetch()} refreshing={locationsQuery.isFetching} />
            {canOperate && (
              <Button variant="contained" startIcon={<PlusIcon />} onClick={() => openLoadDialog()} disabled={!locationsQuery.data}>
                Load pallet
              </Button>
            )}
          </>
        }
      />

      <QueryContent query={locationsQuery}>
        {() => (
          <>
            {successMessage && (
              <Alert severity="success" onClose={() => setSuccessMessage(null)}>
                {successMessage}
              </Alert>
            )}

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', lg: '1.35fr 0.95fr' },
                gap: 3,
                alignItems: 'start',
              }}
            >
              <FloorGrid locations={locations} selectedCode={selectedCode} onSelect={handleSelectLocation} />

              {isDesktop && (
                <Box sx={isWide ? { position: 'sticky', top: 24 } : undefined}>
                  <LocationDetails
                    location={selectedLocation}
                    canOperate={canOperate}
                    onRequestLoad={(code) => openLoadDialog(code)}
                    onUnload={handleUnload}
                    unloading={unloading}
                    unloadError={unloadError}
                  />
                </Box>
              )}
            </Box>
          </>
        )}
      </QueryContent>

      {!isDesktop && (
        <Drawer
          anchor="bottom"
          open={mobileDetailsOpen && Boolean(selectedLocation)}
          onClose={() => {
            setMobileDetailsOpen(false)
            setUnloadError(null)
          }}
          slotProps={{
            paper: {
              sx: {
                borderTopLeftRadius: 16,
                borderTopRightRadius: 16,
                p: 2.5,
                pb: 'calc(24px + env(safe-area-inset-bottom))',
                maxHeight: '85dvh',
                overflowY: 'auto',
              },
            },
          }}
        >
          <LocationDetails
            embedded
            location={selectedLocation}
            canOperate={canOperate}
            onRequestLoad={(code) => openLoadDialog(code)}
            onUnload={handleUnload}
            unloading={unloading}
            unloadError={unloadError}
            onClose={() => {
              setMobileDetailsOpen(false)
              setUnloadError(null)
            }}
          />
        </Drawer>
      )}

      {canOperate && (
        <LoadPalletDialog
          open={loadDialogOpen}
          locations={locations}
          initialLocation={loadInitialLocation}
          onClose={() => setLoadDialogOpen(false)}
          onLoaded={handleLoaded}
          onConflict={() => queryClient.invalidateQueries({ queryKey: LOCATIONS_QUERY_KEY })}
        />
      )}
    </>
  )
}
