
// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import UserListTable from '@views/apps/ecommerce/user/UserTable'

const StokItemIputList = async () => {
  // Vars

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <UserListTable />
      </Grid>
    </Grid>
  )
}

export default StokItemIputList
