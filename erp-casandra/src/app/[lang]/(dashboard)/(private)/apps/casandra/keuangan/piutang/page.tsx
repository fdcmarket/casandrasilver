
// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import ReceivableListTable from '@views/apps/ecommerce/receivable/ReceivableListTable'

const StokItemIputList = async () => {
  // Vars

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <ReceivableListTable />
      </Grid>
    </Grid>
  )
}

export default StokItemIputList
