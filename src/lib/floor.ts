export const FLOOR_COLUMNS = ['A', 'B', 'C', 'D', 'E'] as const
export const FLOOR_ROWS = [5, 4, 3, 2, 1] as const
export const TRANSFER_LOCATION = 'A1'
export const STORAGE_CAPACITY = 24

/** All 25 location codes ordered top-to-bottom (row 5 to 1), left-to-right (A to E). */
export const FLOOR_CODES: string[] = FLOOR_ROWS.flatMap((row) => FLOOR_COLUMNS.map((col) => `${col}${row}`))
