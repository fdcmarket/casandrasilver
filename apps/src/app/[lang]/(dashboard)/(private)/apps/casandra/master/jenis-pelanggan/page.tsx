// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import MasterJenisBarangTable from '@views/apps/ecommerce/master/jenis-input-customer/JenisPelangganTable'

const StokItemIputList = async () => {
  // Vars

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <MasterJenisBarangTable />
      </Grid>
    </Grid>
  )
}

export default StokItemIputList
