'use client'

import { useEcommerceDashboard } from '@/hooks/useEcommerceDashboard'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import CardContent from '@mui/material/CardContent'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import ListItemAvatar from '@mui/material/ListItemAvatar'
import Avatar from '@mui/material/Avatar'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

const PopularProducts = () => {
  const { data, loading } = useEcommerceDashboard()

  if (loading) {
    return (
      <Card>
        <CardHeader title="Popular Products" />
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
      <CardHeader title="Popular Products" />
      <CardContent>
        <List>
          {data?.products.popular.map((product, index) => (
            <ListItem key={product.id} alignItems="flex-start">
              <ListItemAvatar>
                <Avatar 
                  src={product.image} 
                  alt={product.name}
                  sx={{ width: 40, height: 40 }}
                >
                  {product.name.charAt(0)}
                </Avatar>
              </ListItemAvatar>
              <ListItemText
                primary={
                  <Typography variant="subtitle1">
                    {product.name}
                  </Typography>
                }
                secondary={
                  <Box>
                    <Typography variant="body2" color="text.secondary">
                      {product.sales} sales
                    </Typography>
                    <Typography variant="body2" color="primary.main" fontWeight="bold">
                      Rp {product.revenue.toLocaleString('id-ID')}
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

export default PopularProducts
