// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import JenisInputBarangTable from '@views/apps/ecommerce/master/master-jenis-input-barang/JenisInputBarangTable'

const StokItemIputList = async () => {
  // Vars

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        {/* <ProductCard /> */}
      </Grid>
      <Grid item xs={12}>
        <JenisInputBarangTable />
      </Grid>
    </Grid>
  )
}

export default StokItemIputList
