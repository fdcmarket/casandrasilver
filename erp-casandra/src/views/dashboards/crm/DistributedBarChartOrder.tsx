// components/DistributedBarChartOrder.tsx
'use client'

import { useDashboardData } from '@/hooks/useDashboardData'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

const DistributedBarChartOrder = () => {
  const { data, loading } = useDashboardData()

  return (
    <Card>
      <CardHeader title="Total Orders" />
      <CardContent>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" height={100}>
            <CircularProgress />
          </Box>
        ) : (
          <Box textAlign="center">
            <Typography variant="h4" color="primary.main">
              {data?.statistics.totalOrders || 0}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Last Week
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

export default DistributedBarChartOrder
