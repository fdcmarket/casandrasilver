// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import StockOpnameView from '@views/apps/ecommerce/stockopname/StockopnameView'
import ProductCard from '@views/apps/ecommerce/products/list/ProductCard'

// Data Imports
import { getEcommerceData } from '@/app/server/actions'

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
          <StockOpnameView id={opnameId} />
        </Grid>
      </Grid>
    )
  }

export default InputStockOpnamePage
