// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import MasterKadarTable from '@views/apps/ecommerce/master/kadar/MasterKadarTable'

const StokItemIputList = async () => {
  // Vars

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <MasterKadarTable />
      </Grid>
    </Grid>
  )
}

export default StokItemIputList
