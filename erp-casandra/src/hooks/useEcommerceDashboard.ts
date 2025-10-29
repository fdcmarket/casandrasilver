import { useState, useEffect } from 'react'

interface EcommerceDashboardData {
  congratulations: {
    totalSales: number
    growthPercentage: number
    period: string
  }
  statistics: {
    sales: {
      total: number
      trend: number
      comparison: string
    }
    orders: {
      total: number
      trend: number
      comparison: string
    }
    customers: {
      total: number
      trend: number
      comparison: string
    }
    products: {
      total: number
      trend: number
      comparison: string
    }
  }
  charts: {
    profitTrend: any[]
    salesTarget: any
    salesByItemType: any[]
    revenueReport: any[]
    earningReports: any[]
  }
  products: {
    popular: any[]
  }
  orders: {
    recent: any[]
  }
  transactions: {
    recent: any[]
  }
  invoices: {
    data: any[]
  }
}

export const useEcommerceDashboard = () => {
  const [data, setData] = useState<EcommerceDashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/apps/casandra/ecommerce-dashboard')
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
