import { Box, Stack } from '@mui/material'
import type { UseQueryResult } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { ErrorAlert } from './error-alert'
import { PageLoader } from './page-loader'

type QueryContentProps<T> = {
  query: UseQueryResult<T>
  spacing?: number
  children: (data: T) => ReactNode
}

/** Loader first, then an error with retry; once data exists a failed refresh shows above the stale data. */
export function QueryContent<T>({ query, spacing = 2.5, children }: QueryContentProps<T>) {
  if (query.isLoading) return <PageLoader fullScreen={false} />
  if (query.data === undefined) {
    if (!query.isError) return null
    return (
      <Box sx={{ maxWidth: 520 }}>
        <ErrorAlert error={query.error} onRetry={() => query.refetch()} />
      </Box>
    )
  }
  return (
    <Stack spacing={spacing}>
      {query.isError && <ErrorAlert error={query.error} onRetry={() => query.refetch()} />}
      {children(query.data)}
    </Stack>
  )
}
