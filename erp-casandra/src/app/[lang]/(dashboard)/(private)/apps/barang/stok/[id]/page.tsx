// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import StockItemDetailPage from '@views/apps/ecommerce/barang/DetailItems'
import ProductCard from '@views/apps/ecommerce/products/list/ProductCard'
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
        <StockItemDetailPage id={id} />
      </Grid>
    </Grid>
  )
}

export default eCommerceProductsList
