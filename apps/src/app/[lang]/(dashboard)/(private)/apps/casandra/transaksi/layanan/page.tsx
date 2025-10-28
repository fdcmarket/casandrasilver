// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import ServiceTransactionListTable from '@views/apps/ecommerce/master/service-transaction/ServiceTransactionListTable'



const eCommerceProductsList = async () => {

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
     
      </Grid>
      <Grid item xs={12}>
        <ServiceTransactionListTable />
      </Grid>
    </Grid>
  )
}

export default eCommerceProductsList
