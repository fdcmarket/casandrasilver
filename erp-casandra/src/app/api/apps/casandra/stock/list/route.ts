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

    // Ambil data stockItem
    const stockItems = await prisma.stockItem.findMany({
      where: whereClause,
      include: {
        item_type: { select: { id: true, code: true, name: true } },
        kadar: { select: { id: true, code: true, rate: true } },
        created_by: { select: { id: true, name: true, email: true } },
        // Include items untuk menghitung total quantity
        items: {
          where: {
            deleted_at: null,
            status:'stok'
          },
          select: {
            quantity: true
          }
        }
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit
    })

    // Hitung total quantity dari items yang terkait dengan setiap stockItem
    const stockItemsWithQuantity = stockItems.map(stockItem => ({
      ...stockItem,
      // Hitung total quantity dari semua items yang terkait
      totalQuantity: stockItem.items.reduce((sum, item) => sum + item.quantity, 0),
      // Hitung jumlah item (banyaknya records di tabel items)
      itemCount: stockItem.items.length
    }))

    return NextResponse.json({
      success: true,
      data: stockItemsWithQuantity,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching stock items:', error)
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
