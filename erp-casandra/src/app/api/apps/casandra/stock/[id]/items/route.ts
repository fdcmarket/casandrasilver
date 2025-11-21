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

    if (!stockItemId) {
      return NextResponse.json({
        success: false,
        error: 'Stock Item ID is required'
      }, { status: 400 })
    }

    // Pagination
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    // Sorting
    const sortBy = searchParams.get('sortBy') || 'created_at'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    // Filter
    const searchTerm = searchParams.get('search') || ''
    const statusFilter = searchParams.get('status') || ''

    // Ambil stock item utama
    const stockItem = await prisma.stockItem.findUnique({
      where: {
        id: stockItemId,
        deleted_at: null
      },
      include: {
        item_type: true,
        kadar: true,
        created_by: true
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
      stockItemId,
      deleted_at: null
    }

    if (statusFilter) whereClause.status = statusFilter

    if (searchTerm) {
      whereClause.OR = [
        { barcode: { contains: searchTerm } },
        { model: { contains: searchTerm } },
        { note: { contains: searchTerm } }
      ]
    }

    // Hitung total items (global, untuk pagination)
    const totalCount = await prisma.item.count({
      where: whereClause
    })

    // Sorting
    let orderBy: any = {}
    if (sortBy.includes('.')) {
      const [relation, field] = sortBy.split('.')
      orderBy = { [relation]: { [field]: sortOrder } }
    } else {
      orderBy = { [sortBy]: sortOrder }
    }

    // 🔥 Ambil SEMUA items untuk total quantity (TANPA pagination)
    const allItems = await prisma.item.findMany({
      where: {
        stockItemId,
        deleted_at: null
      },
      select: { quantity: true }
    })

    // 🔥 Total global TIDAK terpengaruh pagination
    const totalQuantityGlobal = allItems.reduce(
      (sum, item) => sum + (item.quantity || 0),
      0
    )

    // Ambil items untuk halaman saat ini (pagination)
    const items = await prisma.item.findMany({
      where: whereClause,
      include: {
        stockItem: {
          include: {
            item_type: true,
            kadar: true
          }
        },
        type: true,
        rate: true
      },
      orderBy,
      skip,
      take: limit
    })

    const formattedItems = items.map(item => {
      const itemType = item.stockItem?.item_type || item.type
      const kadar = item.stockItem?.kadar || item.rate

      return {
        id: item.id,
        code: item.stockItem?.code || '',
        barcode: item.barcode || '',
        berat: Number(item.weight || item.stockItem?.berat || 0),
        item_type: itemType ? {
          id: itemType.id,
          code: itemType.code,
          name: itemType.name
        } : null,
        kadar: kadar ? {
          id: kadar.id,
          code: kadar.code,
          rate: Number(kadar.rate),
          price: Number(kadar.price)
        } : null,
        model: item.model,
        note: item.note,
        quantity: item.quantity,
        status: item.status,
        restockCount: item.restockCount,
        isNew: item.isNew,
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
      item_type: stockItem.item_type,
      kadar: stockItem.kadar,
      created_by: stockItem.created_by,
      created_at: stockItem.created_at,

      // 🔥 Global count & quantity (TIDAK terpengaruh pagination)
      total_items: totalCount,
      total_quantity: totalQuantityGlobal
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
