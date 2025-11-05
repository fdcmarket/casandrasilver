// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import TransactionHistoryTable from '@views/apps/ecommerce/master/customers/TransactionHistoryTable'



const eCommerceProductsList = async () => {

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
     
      </Grid>
      <Grid item xs={12}>
        <TransactionHistoryTable />
      </Grid>
    </Grid>
  )
}

export default eCommerceProductsList
