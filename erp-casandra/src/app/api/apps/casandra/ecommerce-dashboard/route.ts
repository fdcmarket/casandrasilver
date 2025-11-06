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

    // 1. Statistics Card Data (Total Sales, Orders, Customers, Profit)
    const [
      totalSales,
      totalOrders,
      totalCustomers,
      totalProducts
    ] = await Promise.all([
      // Total Sales
      prisma.sale.aggregate({
        where: {
          deleted_at: null,
          date: {
            gte: startOfMonth
          }
        },
        _sum: {
          totalPrice: true
        }
      }),

      // Total Orders
      prisma.order.count({
        where: {
          deleted_at: null,
          created_at: {
            gte: startOfMonth
          }
        }
      }),

      // Total Customers
      prisma.customer.count({
        where: {
          deleted_at: null
        }
      }),

      // Total Products
      prisma.stockItem.count({
        where: {
          deleted_at: null
        }
      })
    ])

    // 2. Profit Trend (LineChartProfit) - Last 6 months
    const profitTrend = await prisma.$queryRaw`
      SELECT 
        MONTH(s.date) as month,
        YEAR(s.date) as year,
        SUM(s.totalPrice) as revenue,
        SUM(si.quantity * (si.price - COALESCE(i.price, 0))) as profit
      FROM Sales s
      LEFT JOIN sale_items si ON s.id = si.sale_id AND si.deleted_at IS NULL
      LEFT JOIN items i ON si.item_id = i.id AND i.deleted_at IS NULL
      LEFT JOIN stock_items  st ON i.stock_item_id = st.id AND st.deleted_at IS NULL
      LEFT JOIN master_kadar mk ON st.kadar_id = mk.id AND mk.deleted_at IS NULL
      WHERE s.deleted_at IS NULL 
        AND s.date >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY YEAR(s.date), MONTH(s.date)
      ORDER BY year, month
    `

    // 3. Sales Target (RadialBarChart) - Monthly target vs actual
    const monthlyTarget = 100000000 // Target 100 juta per bulan
    const monthlySales = await prisma.sale.aggregate({
      where: {
        deleted_at: null,
        date: {
          gte: startOfMonth
        }
      },
      _sum: {
        totalPrice: true
      }
    })

    const salesTarget = {
      target: monthlyTarget,
      achieved: Number(monthlySales._sum.totalPrice || 0),
      percentage: Math.min(100, (Number(monthlySales._sum.totalPrice || 0) / monthlyTarget) * 100)
    }

    // 4. Sales by items Type (DonutChartGeneratedLeads)
    const salesByItemType = await prisma.$queryRaw`
      SELECT 
        mit.name as item_type,
        COUNT(si.id) as transaction_count,
        SUM(si.subtotal) as total_revenue
      FROM  sale_items si
      INNER JOIN Sales s ON si.sale_id = s.id AND s.deleted_at IS NULL
      INNER JOIN items i ON si.item_id = i.id AND i.deleted_at IS NULL
      INNER JOIN stock_items  st ON i.stock_item_id = st.id AND st.deleted_at IS NULL
      INNER JOIN master_item_types mit ON st.item_type_id = mit.id AND mit.deleted_at IS NULL
      WHERE si.deleted_at IS NULL
        AND s.date >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY mit.name
      ORDER BY total_revenue DESC
    `

    // 5. Revenue Report (Weekly revenue for current month)
    const revenueReport = await prisma.$queryRaw`
      SELECT 
        WEEK(s.date, 1) - WEEK(DATE_SUB(s.date, INTERVAL DAYOFMONTH(s.date)-1 DAY), 1) + 1 as week_number,
        SUM(s.totalPrice) as revenue,
        COUNT(s.id) as transactions
      FROM Sales s
      WHERE s.deleted_at IS NULL
        AND s.date >= DATE_SUB(NOW(), INTERVAL 1 MONTH)
      GROUP BY WEEK(s.date, 1) - WEEK(DATE_SUB(s.date, INTERVAL DAYOFMONTH(s.date)-1 DAY), 1) + 1
      ORDER BY week_number
    `

    // 6. Earning Reports (Monthly earnings for current year)
    const earningReports = await prisma.$queryRaw`
      SELECT 
        MONTH(date) as month,
        SUM(totalPrice) as earnings,
        COUNT(*) as orders
      FROM Sales 
      WHERE deleted_at IS NULL
        AND YEAR(date) = ${currentYear}
      GROUP BY MONTH(date)
      ORDER BY month
    `

    // 7. Popular Products (Best selling items)
    const popularProducts = await prisma.saleItem.groupBy({
      by: ['itemId'],
      where: {
        deleted_at: null,
        sale: {
          deleted_at: null,
          date: {
            gte: startOfMonth
          }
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
      take: 5
    })

    const popularProductsWithDetails = await Promise.all(
      popularProducts.map(async (item) => {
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
          id: item.itemId,
          name: itemDetail?.stockItem?.item_type?.name || 'Unknown Product',
          sales: item._sum.quantity || 0,
          revenue: Number(item._sum.subtotal || 0),
          image: itemDetail?.imageUrl || '/images/apps/ecommerce/1.png'
        }
      })
    )

    // 8. Recent Orders
    const recentOrders = await prisma.order.findMany({
      where: {
        deleted_at: null
      },
      include: {
        customer: {
          select: {
            name: true
          }
        },
        sale: {
          select: {
            totalPrice: true
          }
        }
      },
      orderBy: {
        created_at: 'desc'
      },
      take: 6
    })

    const formattedOrders = recentOrders.map(order => ({
      id: order.id,
      customer: order.customer?.name || 'Unknown Customer',
      date: order.created_at,
      amount: order.sale?.totalPrice ? Number(order.sale.totalPrice) : 0,
      status: order.status,
      code: order.code
    }))

    // 9. Recent Transactions
    const recentTransactions = await prisma.sale.findMany({
      where: {
        deleted_at: null
      },
      include: {
        customer: {
          select: {
            name: true
          }
        }
      },
      orderBy: {
        created_at: 'desc'
      },
      take: 5
    })

    const formattedTransactions = recentTransactions.map(transaction => ({
      id: transaction.id,
      customer: transaction.customer?.name || 'Unknown',
      type: 'Sale',
      amount: Number(transaction.totalPrice),
      status: 'Completed',
      date: transaction.created_at
    }))

    // 10. Invoice Data for InvoiceListTable
    const invoiceData = await prisma.sale.findMany({
      where: {
        deleted_at: null
      },
      include: {
        customer: {
          select: {
            name: true,
            email: true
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
      take: 8
    })

    const formattedInvoiceData = invoiceData.map(invoice => ({
      id: invoice.id,
      total: Number(invoice.totalPrice),
      issuedDate: invoice.date,
      name: invoice.customer?.name || 'Walk-in Customer',
      email: invoice.customer?.email || '-',
      balance: 0, // Assuming all sales are paid immediately
      dueDate: new Date(invoice.date.getTime() + 7 * 24 * 60 * 60 * 1000), // 7 days from sale date
      status: 'Paid'
    }))

    // 11. Congratulations Data (Top performing metrics)
    const topSalesMonth = await prisma.sale.aggregate({
      where: {
        deleted_at: null,
        date: {
          gte: startOfMonth
        }
      },
      _sum: {
        totalPrice: true
      }
    })

    const salesGrowth = await prisma.$queryRaw`
      SELECT 
        (SELECT COALESCE(SUM(totalPrice), 0) FROM Sales WHERE deleted_at IS NULL AND date >= DATE_SUB(NOW(), INTERVAL 1 MONTH)) as current_month,
        (SELECT COALESCE(SUM(totalPrice), 0) FROM Sales WHERE deleted_at IS NULL AND date >= DATE_SUB(NOW(), INTERVAL 2 MONTH) AND date < DATE_SUB(NOW(), INTERVAL 1 MONTH)) as previous_month
    `

    const growthData = salesGrowth as any[]
    const currentMonthSales = Number(growthData[0]?.current_month || 0)
    const previousMonthSales = Number(growthData[0]?.previous_month || 0)
    const growthPercentage = previousMonthSales > 0 
      ? ((currentMonthSales - previousMonthSales) / previousMonthSales) * 100 
      : currentMonthSales > 0 ? 100 : 0

    return NextResponse.json({
      success: true,
      data: {
        // Congratulations Component
        congratulations: {
          totalSales: Number(topSalesMonth._sum.totalPrice || 0),
          growthPercentage: growthPercentage,
          period: 'this month'
        },

        // Statistics Cards
        statistics: {
          sales: {
            total: Number(totalSales._sum.totalPrice || 0),
            trend: 25, // Example trend percentage
            comparison: 'vs last month'
          },
          orders: {
            total: totalOrders,
            trend: 15,
            comparison: 'vs last month'
          },
          customers: {
            total: totalCustomers,
            trend: 8,
            comparison: 'vs last month'
          },
          products: {
            total: totalProducts,
            trend: 12,
            comparison: 'vs last month'
          }
        },

        // Charts Data
        charts: {
          profitTrend: profitTrend,
          salesTarget: salesTarget,
          salesByItemType: salesByItemType,
          revenueReport: revenueReport,
          earningReports: earningReports
        },

        // Products & Orders
        products: {
          popular: popularProductsWithDetails
        },

        orders: {
          recent: formattedOrders
        },

        transactions: {
          recent: formattedTransactions
        },

        invoices: {
          data: formattedInvoiceData
        }
      }
    })

  } catch (error) {
    console.error('Error fetching ecommerce dashboard data:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        //details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    )
  }
}
