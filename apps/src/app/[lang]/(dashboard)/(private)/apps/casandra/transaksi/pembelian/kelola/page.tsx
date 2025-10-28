// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import PurchaseItemsTable from '@views/apps/ecommerce/master/pembelian/kelola/kelolaPembelianTable'
import ProductCard from '@views/apps/ecommerce/products/list/ProductCard'

// Data Imports
import { getEcommerceData } from '@/app/server/actions'

const eCommerceProductsList = async () => {
  // Vars
 

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <PurchaseItemsTable />
      </Grid>
    </Grid>
  )
}

export default eCommerceProductsList
