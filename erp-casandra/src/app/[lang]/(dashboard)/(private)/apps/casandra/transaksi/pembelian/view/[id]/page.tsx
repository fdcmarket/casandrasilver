// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import ViewPurchasePage from '@views/apps/ecommerce/master/pembelian/PembelianDetail'

// Data Imports
import { getEcommerceData } from '@/app/server/actions'

interface PageProps {
    params: {
      id: string
    }
  }
  
const eCommerceProductsList = async ({ params }: PageProps) => {
  // Vars
  const { id } = params

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <ViewPurchasePage id={id} />
      </Grid>
    </Grid>
  )
}

export default eCommerceProductsList
