'use client'

import { useDashboardData } from '@/hooks/useDashboardData'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

const EarningReportsWithTabs = () => {
  const { data, loading } = useDashboardData()

  const totalRevenue = data?.charts.monthlyEarnings?.reduce((sum, month) => 
    sum + Number(month.revenue || 0), 0) || 0

  return (
    <Card>
      <CardHeader title="Earning Reports" />
      <CardContent>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" height={200}>
            <CircularProgress />
          </Box>
        ) : (
          <Box>
            <Typography variant="h4" color="primary.main" gutterBottom>
              Rp {totalRevenue.toLocaleString('id-ID')}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Total Revenue This Year
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

export default EarningReportsWithTabs
