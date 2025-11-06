import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const limit = parseInt(searchParams.get('limit') || '10')

    if (!search) {
      return NextResponse.json({ success: false, error: 'Search parameter is required' }, { status: 400 })
    }

    const items = await prisma.item.findMany({
      where: {
        OR: [
          { barcode: { contains: search } },
          { stockItemId: { contains: search } },
          { model: { contains: search } },
          { note: { contains: search } },
        ],
        deleted_at: null,
        quantity: { gt: 0 }
      },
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
        // Tetap include relasi langsung untuk fallback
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
      take: limit,
      orderBy: {
        barcode: 'asc'
      }
    })

    const formattedItems = items.map(item => {
      // Prioritaskan data dari stockItem, fallback ke relasi langsung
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
        stockItemCode: item.stockItem?.code,// Tambahkan field khusus untuk kode stock item
        stockItemCodeId: item.stockItem?.id,
        price: item.price ? Number(item.price) : 0,
        fee: item.fee ? Number(item.fee) : 0,
      }
    })

    return NextResponse.json({
      success: true,
      data: formattedItems
    })

  } catch (error) {
    console.error('Error searching items:', error)
    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error',
      //details: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 })
  }
}
