// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import CashFlowListTable from '@views/apps/ecommerce/keuangan/cashflow/CashFlowList'
const StokItemIputList = async () => {
  // Vars

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <CashFlowListTable />
      </Grid>
    </Grid>
  )
}

export default StokItemIputList
