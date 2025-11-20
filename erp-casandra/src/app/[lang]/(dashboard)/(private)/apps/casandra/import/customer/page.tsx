// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import CustomerManagement from '@views/apps/ecommerce/import/customer'

const StokItemIputList = async () => {
  // Vars

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <CustomerManagement />
      </Grid>
    </Grid>
  )
}

export default StokItemIputList
