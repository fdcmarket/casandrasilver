// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import MasterJenisPembayaran from '@views/apps/ecommerce/master/jenis-pembayaran/MasterJenisPembayaran'

const StokItemIputList = async () => {
  // Vars

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <MasterJenisPembayaran />
      </Grid>
    </Grid>
  )
}

export default StokItemIputList
