// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import InputStockOpnameForm from '@/views/apps/ecommerce/stokopname_lama/inputStokOpname'

interface PageProps {
  params: {
    opnameId: string
  }
}

const InputStockOpnamePage = async ({ params }: PageProps) => {
  const { opnameId } = params

  return (
    <Grid container spacing={6}>
      <Grid item xs={12}>
        <InputStockOpnameForm opnameId={opnameId} />
      </Grid>
    </Grid>
  )
}

export default InputStockOpnamePage
