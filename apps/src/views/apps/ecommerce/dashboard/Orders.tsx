'use client'

import { useEcommerceDashboard } from '@/hooks/useEcommerceDashboard'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import Chip from '@mui/material/Chip'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

const Orders = () => {
  const { data, loading } = useEcommerceDashboard()

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'lunas': return 'success'
      case 'antrian': return 'warning'
      case 'batal': return 'error'
      default: return 'default'
    }
  }

  if (loading) {
    return (
      <Card>
        <CardHeader title="Recent Orders" />
        <CardContent>
          <Box display="flex" justifyContent="center" alignItems="center" height={200}>
            <CircularProgress />
          </Box>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader title="Recent Orders" />
      <CardContent>
        <List>
          {data?.orders.recent.map((order) => (
            <ListItem key={order.id} alignItems="flex-start">
              <ListItemText
                primary={
                  <Box display="flex" justifyContent="space-between" alignItems="center">
                    <Typography variant="subtitle1">
                      {order.customer}
                    </Typography>
                    <Chip 
                      label={order.status} 
                      color={getStatusColor(order.status) as any}
                      size="small"
                    />
                  </Box>
                }
                secondary={
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      {order.code}
                    </Typography>
                    <Typography variant="body2" color="primary.main" fontWeight="bold">
                      Rp {order.amount.toLocaleString('id-ID')}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {new Date(order.date).toLocaleDateString('id-ID')}
                    </Typography>
                  </Box>
                }
              />
            </ListItem>
          ))}
        </List>
      </CardContent>
    </Card>
  )
}

export default Orders
