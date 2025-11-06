import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date')

    if (!date) {
      return NextResponse.json(
        { success: false, error: 'Date parameter is required' },
        { status: 400 }
      )
    }

    const startDate = new Date(date)
    const endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000)

    // Fetch data dari semua tabel terkait
    const [
      serviceTransactions,
      sales,
      stockInbounds,
      stockOutbounds,
      stockOpnames
    ] = await Promise.all([
      // Cucian
      prisma.serviceTransaction.findMany({
        where: {
          date: {
            gte: startDate,
            lt: endDate
          },
          service_type: 'cucian',
          deleted_at: null
        },
        include: {
          customer: true
        }
      }),

      // Penjualan
      prisma.sale.findMany({
        where: {
          date: {
            gte: startDate,
            lt: endDate
          },
          deleted_at: null
        },
        include: {
          customer: true,
          saleItems: {
            include: {
              items: true
            }
          }
        }
      }),

      // Barang Baru (Stock Inbound)
      prisma.stockInbound.findMany({
        where: {
          date: {
            gte: startDate,
            lt: endDate
          },
          deleted_at: null
        },
        include: {
          details: {
            include: {
              stockItem: {
                include: {
                  item_type: true,
                  kadar: true
                }
              },
              MasterSupplier: true
            }
          },
          supplier: true
        }
      }),

      // Barang Keluar (Stock Outbound)
      prisma.stockOutbound.findMany({
        where: {
          date: {
            gte: startDate,
            lt: endDate
          },
          deleted_at: null
        },
        include: {
          details: {
            include: {
              stockItem: {
                include: {
                  item_type: true,
                  kadar: true
                }
              }
            }
          }
        }
      }),

      // Barang Hilang (Stock Opname)
      prisma.stockOpname.findMany({
        where: {
          date: {
            gte: startDate,
            lt: endDate
          },
          deleted_at: null
        },
        include: {
          details: {
            where: {
              // Filter sudah dilakukan di query level
              variance: { lt: 0 }
            },
            include: {
              stockItem: {
                include: {
                  item_type: true,
                  kadar: true
                }
              }
            }
          }
        }
      })
    ])

    // Transform data menjadi format yang konsisten
    const transactions: any[] = []

    // Process Cucian
    serviceTransactions.forEach(transaction => {
      transactions.push({
        type: 'cucian' as const,
        description: `Service Cucian - ${transaction.description || 'Tanpa keterangan'}`,
        quantity: 1,
        weight: 0,
        amount: Number(transaction.amount),
        code: transaction.code,
        customer: transaction.customer?.name,
        timestamp: transaction.date.toISOString()
      })
    })

    // Process Penjualan
    sales.forEach(sale => {
      const totalWeight = sale.saleItems.reduce((sum, item) => sum + Number(item.items?.weight || 0), 0)
      const totalQuantity = sale.saleItems.reduce((sum, item) => sum + item.quantity, 0)
      
      transactions.push({
        type: 'penjualan' as const,
        description: `Penjualan - ${sale.customer?.name || 'Tanpa customer'}`,
        quantity: totalQuantity,
        weight: totalWeight,
        amount: Number(sale.totalPrice),
        code: sale.code,
        customer: sale.customer?.name,
        timestamp: sale.date.toISOString()
      })
    })

    // Process Barang Baru
    stockInbounds.forEach(inbound => {
      inbound.details.forEach(detail => {
        transactions.push({
          type: 'barang_baru' as const,
          description: `Barang Masuk - ${detail.stockItem?.item_type?.name || 'Unknown'}`,
          quantity: detail.quantity,
          weight: Number(detail.weight || 0),
          code: inbound.code,
          supplier: inbound.supplier?.name || detail.MasterSupplier?.name,
          timestamp: inbound.date.toISOString()
        })
      })
    })

    // Process Barang Keluar
    stockOutbounds.forEach(outbound => {
      outbound.details.forEach(detail => {
        transactions.push({
          type: 'barang_keluar' as const,
          description: `Barang Keluar - ${detail.stockItem?.item_type?.name || 'Unknown'}`,
          quantity: detail.quantity,
          weight: Number(detail.weight),
          code: outbound.code,
          timestamp: outbound.date.toISOString()
        })
      })
    })

    // Process Barang Hilang - DIPERBAIKI: konversi Decimal ke Number
    stockOpnames.forEach(opname => {
      opname.details.forEach(detail => {
        // Konversi variance dari Decimal ke Number sebelum dibandingkan
        const varianceNumber = detail.variance ? Number(detail.variance) : 0
        
        if (varianceNumber < 0) {
          transactions.push({
            type: 'barang_hilang' as const,
            description: `Barang Hilang - ${detail.stockItem?.item_type?.name || 'Unknown'}`,
            quantity: Math.abs((detail.actualQuantity || 0) - detail.systemQuantity),
            weight: Math.abs(varianceNumber),
            code: opname.code,
            timestamp: opname.date.toISOString()
          })
        }
      })
    })

    // Sort by timestamp
    transactions.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())

    // Calculate summary
    const summary = {
      totalCucian: serviceTransactions.reduce((sum, t) => sum + Number(t.amount || 0), 0),
      totalPenjualan: sales.reduce((sum, s) => sum + Number(s.totalPrice || 0), 0),
      totalBarangBaru: stockInbounds.reduce((sum, i) => 
        sum + i.details.reduce((detailSum, d) => detailSum + Number(d.weight || 0), 0), 0
      ),
      totalBarangKeluar: stockOutbounds.reduce((sum, o) => 
        sum + o.details.reduce((detailSum, d) => detailSum + Number(d.weight), 0), 0
      ),
      totalBarangHilang: stockOpnames.reduce((sum, o) => 
        sum + o.details.reduce((detailSum, d) => {
          const variance = d.variance ? Number(d.variance) : 0
          return detailSum + (variance < 0 ? Math.abs(variance) : 0)
        }, 0), 0
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        tanggal: date,
        transactions,
        summary
      }
    })

  } catch (error) {
    console.error('Error fetching transaction details:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}