// components/LineAreaYearlySalesChart.tsx
'use client'

import { useDashboardData } from '@/hooks/useDashboardData'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

const LineAreaYearlySalesChart = () => {
  const { data, loading } = useDashboardData()

  const totalYearlySales = data?.charts.monthlySales?.reduce((sum, month) => sum + Number(month.total_sales || 0), 0) || 0

  return (
    <Card>
      <CardHeader title="Yearly Sales" />
      <CardContent>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" height={100}>
            <CircularProgress />
          </Box>
        ) : (
          <Box textAlign="center">
            <Typography variant="h4" color="success.main">
              Rp {totalYearlySales.toLocaleString('id-ID')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              This Year
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

export default LineAreaYearlySalesChart
