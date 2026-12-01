const warehouseDateTime = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Kolkata',
})

export function formatWarehouseTime(iso: string): string {
  return `${warehouseDateTime.format(new Date(iso))} IST`
}
