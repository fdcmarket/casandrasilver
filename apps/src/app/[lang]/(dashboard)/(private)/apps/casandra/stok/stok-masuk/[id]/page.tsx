// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import StockInboundDetail from '@views/apps/ecommerce/stok-masuk/detail'


// Data Imports
import { getEcommerceData } from '@/app/server/actions'

  // Vars
interface PageProps {
    params: {
      id: string
    }
  }

const eCommerceProductsList = async ({ params }: PageProps) => {


const { id } = params
  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
    <Grid item xs={12}>
      <StockInboundDetail id={id} />
    </Grid>
    </Grid>
  )
}

export default eCommerceProductsList
