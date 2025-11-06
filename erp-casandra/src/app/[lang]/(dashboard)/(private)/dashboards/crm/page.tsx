// views/dashboards/crm/DashboardCRM.tsx
'use client'

// MUI Imports
import Grid from '@mui/material/Grid'

// Component Imports
import DistributedBarChartOrder from '@views/dashboards/crm/DistributedBarChartOrder'
import LineAreaYearlySalesChart from '@views/dashboards/crm/LineAreaYearlySalesChart'
import CardStatVertical from '@/components/card-statistics/Vertical'
import BarChartRevenueGrowth from '@views/dashboards/crm/BarChartRevenueGrowth'
import EarningReportsWithTabs from '@views/dashboards/crm/EarningReportsWithTabs'
import RadarSalesChart from '@views/dashboards/crm/RadarSalesChart'
import SalesByCountries from '@views/dashboards/crm/SalesByCountries'
import ProjectStatus from '@views/dashboards/crm/ProjectStatus'
import ActiveProjects from '@views/dashboards/crm/ActiveProjects'
import LastTransaction from '@views/dashboards/crm/LastTransaction'
import ActivityTimeline from '@views/dashboards/crm/ActivityTimeline'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'

// Custom Hook
import { useDashboardData } from '@/hooks/useDashboardData'

const DashboardCRM = () => {
  const { data, loading } = useDashboardData()

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height="400px">
        <CircularProgress />
      </Box>
    )
  }

  return (
    <Grid container spacing={6}>
      <Grid item xs={12} sm={6} md={4} lg={2}>
        <DistributedBarChartOrder />
      </Grid>
      <Grid item xs={12} sm={6} md={4} lg={2}>
        <LineAreaYearlySalesChart />
      </Grid>
      <Grid item xs={12} sm={6} md={4} lg={2}>
        <CardStatVertical
          title='Total Profit'
          subtitle='Last Week'
          stats={`Rp ${data?.statistics.totalProfit.toLocaleString('id-ID') || '0'}`}
          avatarColor='error'
          avatarIcon='tabler-credit-card'
          avatarSkin='light'
          avatarSize={44}
          chipText={(data?.statistics?.totalProfit ?? 0) >= 0 ? '+12.2%' : '-12.2%'}
          chipColor={(data?.statistics?.totalProfit ?? 0) >= 0 ? 'success' : 'error'}
          chipVariant='tonal'
        />
      </Grid>
      <Grid item xs={12} sm={6} md={4} lg={2}>
        <CardStatVertical
          title='Total Sales'
          subtitle='Last Week'
          stats={`Rp ${data?.statistics.totalSales.toLocaleString('id-ID') || '0'}`}
          avatarColor='success'
          avatarIcon='tabler-currency-dollar'
          avatarSkin='light'
          avatarSize={44}
          chipText='+24.67%'
          chipColor='success'
          chipVariant='tonal'
        />
      </Grid>
      <Grid item xs={12} md={8} lg={4}>
        <BarChartRevenueGrowth />
      </Grid>
      <Grid item xs={12} lg={8}>
        {/* <EarningReportsWithTabs data={data?.charts.monthlyEarnings} /> */}
      </Grid>
      <Grid item xs={12} md={6} lg={4}>
        {/* <RadarSalesChart data={data?.charts.salesByCustomerType} /> */}
      </Grid>
      <Grid item xs={12} md={6} lg={4}>
        {/* <SalesByCountries data={data?.charts.bestSellingItems} /> */}
      </Grid>
      <Grid item xs={12} md={6} lg={4}>
        {/* <ProjectStatus data={data?.charts.orderStatus} /> */}
      </Grid>
      <Grid item xs={12} md={6} lg={4}>
        {/* <ActiveProjects count={data?.statistics.activeOrders} /> */}
      </Grid>
      <Grid item xs={12} md={6}>
        <LastTransaction />
      </Grid>
      <Grid item xs={12} md={6}>
        <ActivityTimeline />
      </Grid>
    </Grid>
  )
}

export default DashboardCRM
