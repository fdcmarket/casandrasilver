
// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import FinanceHistoryTable from '@views/apps/ecommerce/keuangan/history/FinananceHistory'

const StokItemIputList = async () => {
  // Vars

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <FinanceHistoryTable />
      </Grid>
    </Grid>
  )
}

export default StokItemIputList
