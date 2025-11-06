import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../libs/prisma'
import { Prisma } from '@prisma/client'

interface TotalCountResult {
  total: string
}

interface DateResult {
  tanggal: Date
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Pagination parameters
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    // Filter parameters
    const startDate = searchParams.get('startDate') || ''
    const endDate = searchParams.get('endDate') || ''
    const specificDate = searchParams.get('date') || ''

    // Build date filter conditions menggunakan Prisma.sql
    let dateWhereClause = Prisma.empty
    let dateParams: any[] = []

    if (startDate && endDate) {
      dateWhereClause = Prisma.sql`WHERE date >= ${new Date(startDate)} AND date <= ${new Date(endDate)}`
    } else if (specificDate) {
      const specificDateObj = new Date(specificDate)
      const nextDay = new Date(specificDateObj.getTime() + 24 * 60 * 60 * 1000)
      dateWhereClause = Prisma.sql`WHERE date >= ${specificDateObj} AND date < ${nextDay}`
    }

    // Query untuk mendapatkan semua tanggal yang ada data transaksinya - DIPERBAIKI
    const allDatesQuery = await prisma.$queryRaw<DateResult[]>`
      SELECT DISTINCT DATE(date) as tanggal
      FROM (
        SELECT date FROM stock_inbound WHERE deleted_at IS NULL
        UNION SELECT date FROM stock_outbound WHERE deleted_at IS NULL
        UNION SELECT date FROM sales WHERE deleted_at IS NULL
        UNION SELECT date FROM service_transactions WHERE deleted_at IS NULL
        UNION SELECT date FROM stock_opnames WHERE deleted_at IS NULL
      ) all_dates
      ${dateWhereClause}
      ORDER BY tanggal DESC
      LIMIT ${limit}
      OFFSET ${skip}
    `

    // Query untuk total count - DIPERBAIKI
    const totalCountQuery = await prisma.$queryRaw<TotalCountResult[]>`
      SELECT COUNT(DISTINCT DATE(date)) as total
      FROM (
        SELECT date FROM stock_inbound WHERE deleted_at IS NULL
        UNION SELECT date FROM stock_outbound WHERE deleted_at IS NULL
        UNION SELECT date FROM sales WHERE deleted_at IS NULL
        UNION SELECT date FROM service_transactions WHERE deleted_at IS NULL
        UNION SELECT date FROM stock_opnames WHERE deleted_at IS NULL
      ) all_dates
      ${dateWhereClause}
    `

    const totalCount = parseInt(totalCountQuery[0]?.total || '0')
    const dates = allDatesQuery

    // Jika tidak ada data, return empty array
    if (dates.length === 0) {
      return NextResponse.json({
        success: true,
        data: [],
        pagination: {
          page,
          limit,
          totalCount: 0,
          totalPages: 0
        }
      })
    }

    // Untuk setiap tanggal, hitung data historinya
    const historyData = await Promise.all(
      dates.map(async ({ tanggal }) => {
        const dateStr = tanggal.toISOString().split('T')[0]
        const nextDay = new Date(new Date(dateStr).getTime() + 24 * 60 * 60 * 1000)
        
        // Query untuk setiap komponen data menggunakan approach yang lebih aman
        const [
          cucianData,
          penjualanData,
          barangBaruData,
          barangKeluarData,
          barangHilangData,
          openingData
        ] = await Promise.all([
          // Cucian dari ServiceTransaction
          prisma.serviceTransaction.aggregate({
            where: {
              date: {
                gte: new Date(dateStr),
                lt: nextDay
              },
              service_type: 'cucian',
              deleted_at: null
            },
            _sum: {
              amount: true
            }
          }),

          // Penjualan dari SaleItem (hitung total quantity dan berat)
          prisma.saleItem.aggregate({
            where: {
              sale: {
                date: {
                  gte: new Date(dateStr),
                  lt: nextDay
                },
                deleted_at: null
              },
              deleted_at: null
            },
            _sum: {
              quantity: true
            }
          }),

          // Barang baru dari StockInboundDetail
          prisma.stockInboundDetail.aggregate({
            where: {
              stockInbound: {
                date: {
                  gte: new Date(dateStr),
                  lt: nextDay
                },
                deleted_at: null
              },
              deleted_at: null
            },
            _sum: {
              weight: true,
              quantity: true
            }
          }),

          // Barang keluar dari stock_outbound Detail
          prisma.stockOutboundDetail.aggregate({
            where: {
              outbound: {
                date: {
                  gte: new Date(dateStr),
                  lt: nextDay
                },
                deleted_at: null
              },
              deleted_at: null
            },
            _sum: {
              weight: true,
              quantity: true
            }
          }),

          // Barang hilang dari stock_opnames (variance negatif)
          prisma.stockOpnameDetail.aggregate({
            where: {
              stockOpname: {
                date: {
                  gte: new Date(dateStr),
                  lt: nextDay
                },
                deleted_at: null
              },
              variance: { lt: 0 },
              deleted_at: null
            },
            _sum: {
              variance: true
            }
          }),

          // Berat awal (dari stock opname hari sebelumnya)
          prisma.stockOpname.findFirst({
            where: {
              date: {
                lt: new Date(dateStr)
              },
              status: 'completed',
              deleted_at: null
            },
            orderBy: {
              date: 'desc'
            },
            select: {
              actualTotalWeight: true,
              actualTotalQuantity: true
            }
          })
        ])

        const beratAwal = openingData?.actualTotalWeight || 0
        const jumlahAwal = openingData?.actualTotalQuantity || 0
        
        const totalBerat = Number(beratAwal) + 
          Number(barangBaruData._sum.weight || 0) - 
          Number(penjualanData._sum.quantity || 0) - 
          Number(barangKeluarData._sum.weight || 0) -
          Number(barangHilangData._sum.variance ? Math.abs(Number(barangHilangData._sum.variance)) : 0)

        const totalJumlah = Number(jumlahAwal) + 
          Number(barangBaruData._sum.quantity || 0) - 
          Number(penjualanData._sum.quantity || 0) - 
          Number(barangKeluarData._sum.quantity || 0)

        return {
          tanggal: dateStr,
          berat_awal: Number(beratAwal),
          jumlah_awal: Number(jumlahAwal),
          cucian: Number(cucianData._sum.amount || 0),
          penjualan_berat: Number(penjualanData._sum.quantity || 0),
          penjualan_jumlah: Number(penjualanData._sum.quantity || 0),
          barang_baru_berat: Number(barangBaruData._sum.weight || 0),
          barang_baru_jumlah: Number(barangBaruData._sum.quantity || 0),
          barang_keluar_berat: Number(barangKeluarData._sum.weight || 0),
          barang_keluar_jumlah: Number(barangKeluarData._sum.quantity || 0),
          total_berat: totalBerat,
          total_jumlah: totalJumlah,
          barang_hilang_berat: Number(barangHilangData._sum.variance ? Math.abs(Number(barangHilangData._sum.variance)) : 0),
          barang_hilang_jumlah: 0
        }
      })
    )

    return NextResponse.json({
      success: true,
      data: historyData,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching item history:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}