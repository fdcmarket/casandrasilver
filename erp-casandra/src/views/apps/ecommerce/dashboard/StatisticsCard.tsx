'use client'

import { useEcommerceDashboard } from '@/hooks/useEcommerceDashboard'
import Grid from '@mui/material/Grid'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

const StatisticsCard = () => {
  const { data, loading } = useEcommerceDashboard()

  const stats = [
    {
      title: 'Sales',
      value: data?.statistics.sales.total || 0,
      trend: data?.statistics.sales.trend || 0,
      comparison: data?.statistics.sales.comparison || '',
      color: 'primary'
    },
    {
      title: 'Orders',
      value: data?.statistics.orders.total || 0,
      trend: data?.statistics.orders.trend || 0,
      comparison: data?.statistics.orders.comparison || '',
      color: 'success'
    },
    {
      title: 'Customers',
      value: data?.statistics.customers.total || 0,
      trend: data?.statistics.customers.trend || 0,
      comparison: data?.statistics.customers.comparison || '',
      color: 'warning'
    },
    {
      title: 'Products',
      value: data?.statistics.products.total || 0,
      trend: data?.statistics.products.trend || 0,
      comparison: data?.statistics.products.comparison || '',
      color: 'info'
    }
  ]

  if (loading) {
    return (
      <Card>
        <CardContent>
          <Box display="flex" justifyContent="center" alignItems="center" height={120}>
            <CircularProgress />
          </Box>
        </CardContent>
      </Card>
    )
  }

  return (
    <Grid container spacing={6}>
      {stats.map((stat, index) => (
        <Grid item xs={6} md={3} key={index}>
          <Card>
            <CardContent>
              <Typography variant='h6' sx={{ mb: 1 }}>
                {stat.title}
              </Typography>
              <Typography variant='h4' sx={{ mb: 1, color: `${stat.color}.main` }}>
                {stat.value.toLocaleString('id-ID')}
              </Typography>
              <Typography 
                variant='body2' 
                sx={{ 
                  color: stat.trend >= 0 ? 'success.main' : 'error.main'
                }}
              >
                {stat.trend >= 0 ? '+' : ''}{stat.trend}% {stat.comparison}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  )
}

export default StatisticsCard
