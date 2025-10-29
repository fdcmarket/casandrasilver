// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import AddStockOpnameForm from '@/views/apps/ecommerce/stockopname/AddStockOpnameForm'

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
        <AddStockOpnameForm opnameId={opnameId} />
      </Grid>
    </Grid>
  )
}

export default InputStockOpnamePage
