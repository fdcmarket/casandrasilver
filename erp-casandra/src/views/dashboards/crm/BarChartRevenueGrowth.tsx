// components/BarChartRevenueGrowth.tsx
'use client'

import { useDashboardData } from '@/hooks/useDashboardData'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Chip from '@mui/material/Chip'

const BarChartRevenueGrowth = () => {
  const { data, loading } = useDashboardData()

  return (
    <Card>
      <CardHeader title="Revenue Growth" />
      <CardContent>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" height={120}>
            <CircularProgress />
          </Box>
        ) : (
          <Box textAlign="center">
            <Typography variant="h4" color="primary.main" gutterBottom>
              {data?.statistics.revenueGrowth ? `${data.statistics.revenueGrowth.toFixed(1)}%` : '0%'}
            </Typography>
            <Chip 
              label={data?.statistics.revenueGrowth >= 0 ? "Growth" : "Decline"} 
              color={data?.statistics.revenueGrowth >= 0 ? "success" : "error"}
              size="small"
            />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              Current vs Previous Month
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

export default BarChartRevenueGrowth
