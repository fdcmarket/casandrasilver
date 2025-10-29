import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const currentDate = new Date()
    const currentYear = currentDate.getFullYear()
    const currentMonth = currentDate.getMonth()
    
    // Date ranges
    const startOfWeek = new Date(currentDate)
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay())
    startOfWeek.setHours(0, 0, 0, 0)

    const startOfMonth = new Date(currentYear, currentMonth, 1)
    const startOfYear = new Date(currentYear, 0, 1)

    // 1. Total Orders (Last Week) - FIXED: menggunakan Order bukan orders
    const totalOrdersLastWeek = await prisma.order.count({
      where: {
        created_at: {
          gte: startOfWeek,
          lte: currentDate
        },
        deleted_at: null
      }
    })

    // 2. Total Sales (Last Week) - FIXED: menggunakan Sale bukan sales
    const totalSalesLastWeek = await prisma.sale.aggregate({
      where: {
        created_at: {
          gte: startOfWeek,
          lte: currentDate
        },
        deleted_at: null
      },
      _sum: {
        totalPrice: true
      }
    })

    // 3. Total Profit (Last Week) - Estimasi dari margin penjualan
    const salesWithCost = await prisma.sale.findMany({
      where: {
        created_at: {
          gte: startOfWeek,
          lte: currentDate
        },
        deleted_at: null
      },
      include: {
        saleItems: {
          include: {
            items: {
              include: {
                stockItem: {
                  include: {
                    kadar: true
                  }
                }
              }
            }
          }
        }
      }
    })

    let totalProfit = 0
    salesWithCost.forEach(sale => {
      sale.saleItems.forEach(item => {
        const itemCost = item.items?.stockItem?.kadar?.price || 0
        const sellingPrice = item.price
        const profit = (Number(sellingPrice) - Number(itemCost)) * item.quantity
        totalProfit += profit
      })
    })

    // 4. Monthly Sales Data for Charts - FIXED: menggunakan query yang compatible dengan MySQL
    const monthlySales = await prisma.$queryRaw`
      SELECT 
        MONTH(date) as month,
        SUM(totalPrice) as total_sales,
        COUNT(*) as transaction_count
      FROM sales 
      WHERE YEAR(date) = ${currentYear}
        AND deleted_at IS NULL
      GROUP BY MONTH(date)
      ORDER BY month
    `

    // 5. Revenue Growth (Current Month vs Previous Month)
    const previousMonth = currentMonth === 0 ? 11 : currentMonth - 1
    const previousMonthYear = currentMonth === 0 ? currentYear - 1 : currentYear

    const startOfPreviousMonth = new Date(previousMonthYear, previousMonth, 1)
    const endOfPreviousMonth = new Date(previousMonthYear, previousMonth + 1, 0)

    const currentMonthSales = await prisma.sale.aggregate({
      where: {
        date: {
          gte: startOfMonth,
          lte: currentDate
        },
        deleted_at: null
      },
      _sum: {
        totalPrice: true
      }
    })

    const previousMonthSales = await prisma.sale.aggregate({
      where: {
        date: {
          gte: startOfPreviousMonth,
          lte: endOfPreviousMonth
        },
        deleted_at: null
      },
      _sum: {
        totalPrice: true
      }
    })

    const currentMonthTotal = Number(currentMonthSales._sum.totalPrice || 0)
    const previousMonthTotal = Number(previousMonthSales._sum.totalPrice || 0)

    const revenueGrowth = previousMonthTotal > 0 
      ? ((currentMonthTotal - previousMonthTotal) / previousMonthTotal) * 100
      : currentMonthTotal > 0 ? 100 : 0

    // 6. Sales by Customer Type - FIXED: menggunakan relasi yang benar
    const salesByCustomerType = await prisma.sale.groupBy({
      by: ['customerId'],
      where: {
        date: {
          gte: startOfYear,
          lte: currentDate
        },
        deleted_at: null
      },
      _sum: {
        totalPrice: true
      },
      _count: {
        id: true
      }
    })

    // Get customer details for the grouping
    const customerSales = await Promise.all(
      salesByCustomerType.map(async (sale) => {
        if (!sale.customerId) {
          return {
            customerType: 'Unknown',
            totalSales: Number(sale._sum.totalPrice || 0),
            transactionCount: sale._count.id
          }
        }

        const customer = await prisma.customer.findFirst({
          where: {
            id: sale.customerId,
            deleted_at: null
          },
          include: {
            type: true
          }
        })

        return {
          customerType: customer?.type?.name || 'Unknown',
          totalSales: Number(sale._sum.totalPrice || 0),
          transactionCount: sale._count.id
        }
      })
    )

    // Group by customer type
    const salesByType = customerSales.reduce((acc, curr) => {
      const existing = acc.find(item => item.customerType === curr.customerType)
      if (existing) {
        existing.totalSales += curr.totalSales
        existing.transactionCount += curr.transactionCount
      } else {
        acc.push({ ...curr })
      }
      return acc
    }, [] as any[])

    // 7. Project Status (Order Status) - FIXED: menggunakan Order bukan order
    const orderStatus = await prisma.order.groupBy({
      by: ['status'],
      where: {
        deleted_at: null
      },
      _count: {
        id: true
      }
    })

    // 8. Active Projects (Pending Orders)
    const activeOrders = await prisma.order.count({
      where: {
        status: 'antrian',
        deleted_at: null
      }
    })

    // 9. Last Transactions - FIXED: menggunakan relasi yang benar
    const lastTransactions = await prisma.sale.findMany({
      where: {
        deleted_at: null
      },
      include: {
        customer: {
          select: {
            name: true
          }
        },
        saleItems: {
          include: {
            items: {
              select: {
                model: true
              }
            }
          }
        }
      },
      orderBy: {
        created_at: 'desc'
      },
      take: 5
    })

    const formattedLastTransactions = lastTransactions.map(transaction => ({
      id: transaction.id,
      customer: transaction.customer?.name || 'Unknown',
      amount: Number(transaction.totalPrice),
      date: transaction.created_at,
      status: 'completed',
      items: transaction.saleItems.map(item => item.items?.model).filter(Boolean).join(', ')
    }))

    // 10. Activity Timeline (Recent Activities)
    const recentActivities = await prisma.accessLog.findMany({
      where: {
        deleted_at: null
      },
      include: {
        user: {
          select: {
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        timestamp: 'desc'
      },
      take: 8
    })

    const formattedActivities = recentActivities.map(activity => ({
      id: activity.id,
      user: activity.user?.name || 'System',
      action: activity.action,
      resource: activity.resource,
      description: activity.description,
      timestamp: activity.timestamp
    }))

    // 11. Earning Reports (Monthly Earnings) - FIXED: query MySQL
    const monthlyEarnings = await prisma.$queryRaw`
      SELECT 
        MONTH(date) as month,
        SUM(totalPrice) as revenue,
        COUNT(*) as transactions
      FROM sales 
      WHERE YEAR(date) = ${currentYear}
        AND deleted_at IS NULL
      GROUP BY MONTH(date)
      ORDER BY month
    `

    // 12. Product Performance (Best Selling Items) - FIXED: menggunakan relasi yang benar
    const bestSellingItems = await prisma.saleItem.groupBy({
      by: ['itemId'],
      where: {
        deleted_at: null,
        sale: {
          deleted_at: null
        }
      },
      _sum: {
        quantity: true,
        subtotal: true
      },
      orderBy: {
        _sum: {
          quantity: 'desc'
        }
      },
      take: 10
    })

    const itemsWithDetails = await Promise.all(
      bestSellingItems.map(async (item) => {
        if (!item.itemId) {
          return {
            name: 'Unknown Item',
            quantity: item._sum.quantity || 0,
            revenue: Number(item._sum.subtotal || 0)
          }
        }

        const itemDetail = await prisma.item.findFirst({
          where: {
            id: item.itemId,
            deleted_at: null
          },
          include: {
            stockItem: {
              include: {
                item_type: true
              }
            }
          }
        })

        return {
          name: itemDetail?.stockItem?.item_type?.name || 'Unknown',
          quantity: item._sum.quantity || 0,
          revenue: Number(item._sum.subtotal || 0)
        }
      })
    )

    // 13. Additional Statistics untuk dashboard cards
    const totalCustomers = await prisma.customer.count({
      where: {
        deleted_at: null
      }
    })

    const totalProducts = await prisma.stockItem.count({
      where: {
        deleted_at: null
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        // Card Statistics
        statistics: {
          totalOrders: totalOrdersLastWeek,
          totalSales: Number(totalSalesLastWeek._sum.totalPrice || 0),
          totalProfit: totalProfit,
          revenueGrowth: revenueGrowth,
          activeOrders: activeOrders,
          totalCustomers: totalCustomers,
          totalProducts: totalProducts
        },

        // Charts Data
        charts: {
          monthlySales: monthlySales,
          revenueGrowth: revenueGrowth,
          salesByCustomerType: salesByType,
          orderStatus: orderStatus,
          monthlyEarnings: monthlyEarnings,
          bestSellingItems: itemsWithDetails
        },

        // Recent Data
        recent: {
          lastTransactions: formattedLastTransactions,
          activities: formattedActivities
        }
      }
    })

  } catch (error) {
    console.error('Error fetching dashboard data:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    )
  }
}
