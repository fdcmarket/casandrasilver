'use client'

import { useDashboardData } from '@/hooks/useDashboardData'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

const ProjectStatus = () => {
  const { data, loading } = useDashboardData()

  const totalOrders = data?.charts.orderStatus?.reduce((sum, status) => 
    sum + status._count.id, 0) || 0

  return (
    <Card>
      <CardHeader title="Order Status" />
      <CardContent>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" height={120}>
            <CircularProgress />
          </Box>
        ) : (
          <Box>
            <Typography variant="h6" gutterBottom>
              Total Orders: {totalOrders}
            </Typography>
            {data?.charts.orderStatus?.map((status) => (
              <Box key={status.status} display="flex" justifyContent="space-between" mb={1}>
                <Typography variant="body2">
                  {status.status}:
                </Typography>
                <Typography variant="body2" fontWeight="bold">
                  {status._count.id}
                </Typography>
              </Box>
            ))}
          </Box>
        )}
      </CardContent>
    </Card>
  )
}

export default ProjectStatus
