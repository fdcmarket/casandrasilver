import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const barcode = searchParams.get('barcode') || ''
    const limit = parseInt(searchParams.get('limit') || '10')

    if (!barcode) {
      return NextResponse.json(
        { success: false, error: 'Barcode parameter is required' },
        { status: 400 }
      )
    }

    const items = await prisma.item.findMany({
      where: {
        barcode: {
          contains: barcode
        },
        deleted_at: null
      },
      include: {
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
            price: true
          }
        }
      },
      take: limit,
      orderBy: {
        created_at: 'desc'
      }
    })

    const formattedItems = items.map(item => ({
      id: item.id,
      barcode: item.barcode,
      typeId: item.typeId,
      typeName: item.type?.name,
      weight: item.weight,
      price: item.price,
      fee: item.fee,
      model: item.model,
      imageUrl: item.imageUrl
    }))

    return NextResponse.json({
      success: true,
      data: formattedItems
    })

  } catch (error) {
    console.error('Error searching items:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
