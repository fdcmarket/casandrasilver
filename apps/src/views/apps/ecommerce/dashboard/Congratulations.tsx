'use client'

import { useEcommerceDashboard } from '@/hooks/useEcommerceDashboard'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'

const CongratulationsJohn = () => {
  const { data, loading } = useEcommerceDashboard()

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
    <Card>
      <CardContent>
        <Typography variant='h5' sx={{ mb: 2 }}>
          Congratulations! 🎉
        </Typography>
        <Typography variant='body2' sx={{ mb: 3.5 }}>
          You have done {data?.congratulations.growthPercentage.toFixed(1)}% more sales {data?.congratulations.period}. 
          Check your new badge in your profile.
        </Typography>
        
        <Typography variant='h4' sx={{ mb: 1, color: 'primary.main' }}>
          Rp {data?.congratulations.totalSales.toLocaleString('id-ID')}
        </Typography>
        
        <Typography variant='body2' sx={{ mb: 3 }}>
          Total Sales
        </Typography>
        
        <Button variant='contained' size='small'>
          View Sales
        </Button>
      </CardContent>
    </Card>
  )
}

export default CongratulationsJohn
