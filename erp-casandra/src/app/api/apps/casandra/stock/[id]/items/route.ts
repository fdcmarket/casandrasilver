// app/api/apps/casandra/stock/[id]/items/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const stockItemId = params.id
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
    const statusFilter = searchParams.get('status') || ''

    // Validasi stockItemId
    if (!stockItemId) {
      return NextResponse.json({ 
        success: false, 
        error: 'Stock Item ID is required' 
      }, { status: 400 })
    }

    // Ambil data stock item utama
    const stockItem = await prisma.stockItem.findUnique({
      where: {
        id: stockItemId,
        deleted_at: null
      },
      include: {
        item_type: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        kadar: {
          select: {
            id: true,
            code: true,
            rate: true,
            price: true
          }
        },
        created_by: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    })

    if (!stockItem) {
      return NextResponse.json({ 
        success: false, 
        error: 'Stock item tidak ditemukan' 
      }, { status: 404 })
    }

    // Build where clause untuk items
    let whereClause: any = {
      stockItemId: stockItemId,
      deleted_at: null
    }

    // Tambahkan filter status
    if (statusFilter) {
      whereClause.status = statusFilter
    }

    // Tambahkan search filter
    if (searchTerm) {
      whereClause.OR = [
        { barcode: { contains: searchTerm } },
        { model: { contains: searchTerm } },
        { note: { contains: searchTerm } },
        { stockItem: { code: { contains: searchTerm } } }
      ]
    }

    // Total count items
    const totalCount = await prisma.item.count({ where: whereClause })

    // Build orderBy clause
    let orderBy: any = {}
    if (sortBy.includes('.')) {
      // Untuk sorting relasi (contoh: item_type.name)
      const [relation, field] = sortBy.split('.')
      orderBy = {
        [relation]: {
          [field]: sortOrder
        }
      }
    } else {
      orderBy = {
        [sortBy]: sortOrder
      }
    }

    // Ambil semua items yang terkait dengan stock item ini
    const items = await prisma.item.findMany({
      where: whereClause,
      include: {
        stockItem: {
          include: {
            item_type: {
              select: {
                id: true,
                code: true,
                name: true
              }
            },
            kadar: {
              select: {
                id: true,
                code: true,
                rate: true,
                price: true
              }
            }
          }
        },
        type: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        rate: {
          select: {
            id: true,
            code: true,
            rate: true,
            price: true
          }
        }
      },
      orderBy,
      skip,
      take: limit
    })

    // Format data items
    const formattedItems = items.map(item => {
      const itemType = item.stockItem?.item_type || item.type
      const kadar = item.stockItem?.kadar || item.rate
      
      return {
        id: item.id,
        code: item.stockItem?.code || item.stockItemId || '',
        barcode: item.barcode || '',
        berat: item.weight ? Number(item.weight) : Number(item.stockItem?.berat || 0),
        item_type: itemType ? {
          id: itemType.id,
          code: itemType.code,
          name: itemType.name
        } : { id: '', code: '', name: 'Tidak ada tipe' },
        kadar: kadar ? {
          id: kadar.id,
          code: kadar.code,
          rate: Number(kadar.rate),
          price: Number(kadar.price)
        } : { id: '', code: '', rate: 0, price: 0 },
        model: item.model,
        note: item.note,
        quantity: item.quantity,
        availableStock: item.quantity,
        status: item.status,
        restockCount: item.restockCount,
        isNew: item.isNew,
        stockItemCode: item.stockItem?.code,
        stockItemCodeId: item.stockItem?.id,
        price: item.price ? Number(item.price) : 0,
        fee: item.fee ? Number(item.fee) : 0,
        created_at: item.created_at,
        updated_at: item.updated_at
      }
    })

    // Data stock item utama
    const stockItemData = {
      id: stockItem.id,
      code: stockItem.code,
      berat: Number(stockItem.berat),
      image_path_url: stockItem.image_path_url,
      item_type: stockItem.item_type ? {
        id: stockItem.item_type.id,
        code: stockItem.item_type.code,
        name: stockItem.item_type.name
      } : null,
      kadar: stockItem.kadar ? {
        id: stockItem.kadar.id,
        code: stockItem.kadar.code,
        rate: Number(stockItem.kadar.rate),
        price: Number(stockItem.kadar.price)
      } : null,
      created_by: stockItem.created_by ? {
        id: stockItem.created_by.id,
        name: stockItem.created_by.name,
        email: stockItem.created_by.email
      } : null,
      created_at: stockItem.created_at,
      total_items: totalCount, // Total semua items (dengan filter)
      total_quantity: formattedItems.reduce((sum, item) => sum + item.quantity, 0)
    }

    return NextResponse.json({
      success: true,
      data: {
        stock_item: stockItemData,
        items: formattedItems,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      }
    })

  } catch (error) {
    console.error('Error fetching stock item details:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error'
    }, { status: 500 })
  }
}