const warehouseDateTime = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Kolkata',
})

const warehouseShortDate = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

export function formatWarehouseTime(iso: string): string {
  return `${warehouseDateTime.format(new Date(iso))} IST`
}

export function formatShortDate(isoDate: string): string {
  return warehouseShortDate.format(new Date(`${isoDate}T12:00:00Z`))
}
