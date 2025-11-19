import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Pagination parameters
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    // Sorting parameters
    const sortBy = searchParams.get('sortBy') || 'created_at'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    // Filter parameters
    const searchTerm = searchParams.get('search') || ''
    const filterField = searchParams.get('filterField') || ''
    const filterOperator = searchParams.get('filterOperator') || 'contains'
    const filterValue = searchParams.get('filterValue') || ''

    // Build where clause for filters
    let whereClause: any = {
      deleted_at: null
    }

    if (searchTerm) {
      whereClause.OR = [
        { code: { contains: searchTerm } },
        { item_type: { name: { contains: searchTerm } } },
        { item_type: { code: { contains: searchTerm } } },
        { kadar: { code: { contains: searchTerm } } },
        { created_by: { name: { contains: searchTerm } } }
      ]
    }

    // Add specific field filtering
    if (filterField && filterValue) {
      const buildFilterCondition = () => {
        switch (filterOperator) {
          case 'startsWith':
            return { startsWith: filterValue }
          case 'endsWith':
            return { endsWith: filterValue }
          case 'equals':
            return { equals: filterValue }
          case 'contains':
          default:
            return { contains: filterValue }
        }
      }

      const fieldMapping: { [key: string]: string } = {
        code: 'code',
        'item_type.code': 'item_type.code',
        'item_type.name': 'item_type.name',
        'kadar.rate': 'kadar.rate',
        berat: 'berat',
        'created_by.name': 'created_by.name'
      }

      const dbField = fieldMapping[filterField] || filterField

      if (dbField.includes('.')) {
        const [relation, field] = dbField.split('.')
        whereClause[relation] = {
          [field]: buildFilterCondition()
        }
      } else {
        whereClause[dbField] = buildFilterCondition()
      }
    }

    // Total count dari stockItem
    const totalCount = await prisma.stockItem.count({ where: whereClause })

    // Ambil data stockItem dengan semua items terkait
    const stockItems = await prisma.stockItem.findMany({
      where: whereClause,
      include: {
        item_type: { select: { id: true, code: true, name: true } },
        kadar: { select: { id: true, code: true, rate: true } },
        created_by: { select: { id: true, name: true, email: true } },
        // Include semua items untuk menghitung berdasarkan status
        items: {
          where: {
            deleted_at: null
          },
          select: {
            id: true,
            quantity: true,
            status: true
          }
        }
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit
    })

    // DEBUG: Cek semua status yang ada di database
    const allItems = await prisma.item.findMany({
      where: {
        deleted_at: null,
        stockItemId: {
          in: stockItems.map(si => si.id)
        }
      },
      select: {
        status: true,
        quantity: true,
        stockItemId: true
      },
      take: 50 // Ambil sample 50 item untuk debug
    })

    console.log('=== DEBUG ITEM STATUS ===')
    const statusCount = allItems.reduce((acc, item) => {
      acc[item.status || 'NULL'] = (acc[item.status || 'NULL'] || 0) + 1
      return acc
    }, {} as Record<string, number>)
    console.log('Status distribution:', statusCount)
    
    // Tampilkan sample items dengan status non-stok
    const nonStokItems = allItems.filter(item => item.status !== 'stok' && item.status !== null)
    console.log('Non-stok items sample:', nonStokItems.slice(0, 10))

    // Hitung total quantity, total sales, dan total stock out untuk setiap stockItem berdasarkan status
    const stockItemsWithCalculations = stockItems.map((stockItem) => {
      const items = stockItem.items

      // DEBUG untuk stockItem tertentu
      console.log(`=== StockItem: ${stockItem.code} ===`)
      console.log('Total items:', items.length)
      
      const statusBreakdown = items.reduce((acc, item) => {
        const status = item.status || 'NULL'
        acc[status] = (acc[status] || 0) + item.quantity
        return acc
      }, {} as Record<string, number>)
      
      console.log('Status breakdown:', statusBreakdown)

      // Hitung berdasarkan status - gunakan exact match
      const totalStok = items
        .filter(item => item.status === 'stok')
        .reduce((sum, item) => sum + 1, 0)

      const totalSales = items
        .filter(item => item.status === 'barang_terjual')
        .reduce((sum, item) => sum + 1, 0)

      const totalStockOut = items
        .filter(item => item.status === 'stok_keluar')
        .reduce((sum, item) => sum + 1, 0)

      const totalHilang = items
        .filter(item => item.status === 'barang_hilang')
        .reduce((sum, item) => sum + 1, 0)

      // Total quantity adalah semua item yang masih aktif
      const totalQuantity = totalStok + totalHilang + totalStockOut + totalSales;

      // Jumlah total records items
      const itemCount = items.length

      const result = {
        ...stockItem,
        totalQuantity,
        itemCount,
        totalSales,
        totalStockOut,
        totalHilang,
        totalStok,
        // Tambahkan debug info sementara
        _debug: {
          statusBreakdown,
          itemsSample: items.slice(0, 5) // Sample 5 items pertama
        }
      }

      console.log(`Calculated for ${stockItem.code}:`, {
        totalStok,
        totalSales, 
        totalStockOut,
        totalHilang,
        totalQuantity
      })

      return result
    })

    return NextResponse.json({
      success: true,
      data: stockItemsWithCalculations,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      },
      // Sertakan debug info di response
      _debug: {
        statusDistribution: statusCount,
        sampleNonStokItems: nonStokItems.slice(0, 5)
      }
    })
  } catch (error) {
    console.error('Error fetching stock items:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
      },
      { status: 500 }
    )
  }
}