import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Pagination
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    // Sorting
    const sortBy = searchParams.get('sortBy') || 'created_at'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    // Filters
    const searchTerm = searchParams.get('search') || ''
    const filterField = searchParams.get('filterField') || ''
    const filterOperator = searchParams.get('filterOperator') || 'contains'
    const filterValue = searchParams.get('filterValue') || ''
    const status = searchParams.get('status') || ''

    // Base where clause
    let whereClause: any = {
      deleted_at: null,
      purchase: {
        purchaseType: { code: 'PBK' }
      }
    }

    if (status) whereClause.status = status

    // Search logic
    if (searchTerm) {
      whereClause.OR = [
        { purchase: { code: { contains: searchTerm, mode: 'insensitive' } } },
        { Item: { barcode: { contains: searchTerm, mode: 'insensitive' } } },
        { Item: { model: { contains: searchTerm, mode: 'insensitive' } } },
        { Item: { stockItem: { code: { contains: searchTerm, mode: 'insensitive' } } } },
        { Item: { stockItem: { item_type: { name: { contains: searchTerm, mode: 'insensitive' } } } } },
        { Item: { stockItem: { kadar: { code: { contains: searchTerm, mode: 'insensitive' } } } } }
      ]
    }

    // Field filtering
    if (filterField && filterValue) {
      const buildFilterCondition = () => {
        switch (filterOperator) {
          case 'startsWith': return { startsWith: filterValue, mode: 'insensitive' }
          case 'endsWith': return { endsWith: filterValue, mode: 'insensitive' }
          case 'equals': return { equals: filterValue, mode: 'insensitive' }
          case 'contains':
          default: return { contains: filterValue, mode: 'insensitive' }
        }
      }

      const fieldMapping: Record<string, string> = {
        'id':'purchase.id',
        'purchase.code': 'purchase.code',
        'Item.stockItem.code': 'Item.stockItem.code',
        'Item.stockItem.item_type.name': 'Item.stockItem.item_type.name',
        'Item.stockItem.kadar.code': 'Item.stockItem.kadar.code',
        'Item.barcode': 'Item.barcode',
        'Item.model': 'Item.model',
        'weight': 'weight',
        'quantity': 'quantity',
        'price': 'price',
        'status': 'status'
      }

      const dbField = fieldMapping[filterField] || filterField
      const parts = dbField.split('.')

      // Build nested where
      let current = whereClause
      for (let i = 0; i < parts.length - 1; i++) {
        current[parts[i]] = current[parts[i]] || {}
        current = current[parts[i]]
      }
      current[parts[parts.length - 1]] = buildFilterCondition()
    }

    // Total count
    const totalCount = await prisma.purchaseItem.count({ where: whereClause })

    // Sorting
    const sortFieldMapping: Record<string, string> = {
      'purchase.code': 'purchase.code',
      'Item.stockItem.code': 'Item.stockItem.code',
      'Item.stockItem.item_type.name': 'Item.stockItem.item_type.name',
      'Item.stockItem.kadar.code': 'Item.stockItem.kadar.code',
      'Item.barcode': 'Item.barcode',
      'Item.model': 'Item.model',
      'weight': 'weight',
      'quantity': 'quantity',
      'price': 'price',
      'status': 'status',
      'created_at': 'created_at'
    }

    const dbSortField = sortFieldMapping[sortBy] || sortBy
    let orderBy: any = {}
    const parts = dbSortField.split('.')
    let currentOrder = orderBy
    for (let i = 0; i < parts.length - 1; i++) {
      currentOrder[parts[i]] = {}
      currentOrder = currentOrder[parts[i]]
    }
    currentOrder[parts[parts.length - 1]] = sortOrder

    // Query data
    const purchaseItems = await prisma.purchaseItem.findMany({
      where: whereClause,
      include: {
        purchase: {
          select: {
            id: true,
            code: true,
            date: true,
            purchaseType: { select: { id: true, code: true, name: true } }
          }
        },
        Item: {
          select: {
            id: true,
            barcode: true,
            model: true,
            stockItem: {
              select: {
                code: true,
                item_type: { select: { name: true } },
                kadar: { select: { code: true } }
              }
            }
          }
        }
      },
      orderBy,
      skip,
      take: limit
    })

    // Transform result to match table fields
    const data = purchaseItems.map(item => ({
      id: item.id,
      status: item.status,
      tanggal: item.purchase?.date.toISOString().split('T')[0] || '-',
      kode_pembelian: item.purchase?.code || '-',
      kode_barang: item.Item?.stockItem?.code || '-',
      jenis: item.Item?.stockItem?.item_type?.name || '-',
      kadar: item.Item?.stockItem?.kadar?.code || '-',
      barcode: item.Item?.barcode || '-',
      berat: item.weight,
      quantity: item.quantity,
      harga: item.price,
      model: item.Item?.model || '-'
    }))

    return NextResponse.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching purchase items:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
