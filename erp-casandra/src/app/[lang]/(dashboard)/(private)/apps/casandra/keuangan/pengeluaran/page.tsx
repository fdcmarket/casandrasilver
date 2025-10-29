
// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import IncomeListTable from '@views/apps/ecommerce/keuangan/pengeluaran/ExpenseTableList'

const StokItemIputList = async () => {
  // Vars

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <IncomeListTable />
      </Grid>
    </Grid>
  )
}

export default StokItemIputList
