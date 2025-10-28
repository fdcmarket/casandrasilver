import { useState, useEffect } from 'react'

interface DashboardData {
  statistics: {
    totalOrders: number
    totalSales: number
    totalProfit: number
    revenueGrowth: number
    activeOrders: number
  }
  charts: {
    monthlySales: any[]
    revenueGrowth: number
    salesByCustomerType: any[]
    orderStatus: any[]
    monthlyEarnings: any[]
    bestSellingItems: any[]
  }
  recent: {
    lastTransactions: any[]
    activities: any[]
  }
}

export const useDashboardData = () => {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/apps/casandra/dashboard')
        const result = await response.json()

        if (result.success) {
          setData(result.data)
        } else {
          setError(result.error || 'Failed to fetch dashboard data')
        }
      } catch (err) {
        setError('Network error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [])

  return { data, loading, error }
}
