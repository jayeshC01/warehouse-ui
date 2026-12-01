import { Box, Paper, Typography } from '@mui/material'
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { DashboardData } from '../../lib/dashboard-api'
import { formatShortDate } from '../../lib/format'
import { floorColors } from '../../lib/theme'

export function OccupancyChart({ data }: { data: DashboardData }) {
  const chartData = data.history.map((day, index) => ({
    ...day,
    label: index === data.history.length - 1 ? `${formatShortDate(day.date)} (Today)` : formatShortDate(day.date),
  }))

  return (
    <Paper elevation={0} sx={{ p: { xs: 2, sm: 3 }, border: '1px solid', borderColor: 'divider' }}>
      <Typography variant="h6" component="h2">
        Seven-day occupancy and free capacity
      </Typography>
      <Typography color="text.secondary" sx={{ fontSize: 13, mt: 0.5, mb: 2.5 }}>
        End-of-day in-stock pallets in warehouse time (IST). Today shows the live count.
      </Typography>

      <Box aria-label="Seven-day occupancy chart" sx={{ width: '100%', height: 280 }}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e3e8f0" />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#55607a' }} axisLine={false} tickLine={false} />
            <YAxis allowDecimals={false} domain={[0, data.capacity]} tick={{ fontSize: 12, fill: '#55607a' }} axisLine={false} tickLine={false} />
            <Tooltip
              contentStyle={{
                borderRadius: 10,
                border: '1px solid #e3e8f0',
                boxShadow: '0 8px 24px rgba(15,23,42,0.08)',
              }}
            />
            <Legend wrapperStyle={{ fontSize: 13, paddingTop: 8 }} />
            <Bar dataKey="occupied" stackId="capacity" name="Occupied" fill={floorColors.occupied} />
            <Bar dataKey="free" stackId="capacity" name="Free" fill={floorColors.free} radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  )
}
