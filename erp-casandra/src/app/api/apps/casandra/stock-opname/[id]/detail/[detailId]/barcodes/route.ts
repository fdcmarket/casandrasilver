import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../../../libs/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; detailId: string } }
) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''

    // Ambil detail opname untuk tahu stockItemId
    const detail = await prisma.stockOpnameDetail.findUnique({
      where: { id: params.detailId },
      include: { stockItem: true }
    })

    if (!detail) {
      return NextResponse.json({ success: false, error: 'Detail opname tidak ditemukan' }, { status: 404 })
    }

    // Ambil semua item terkait stockItemId tsb dengan status 'stok'
    const items = await prisma.item.findMany({
      where: {
        stockItemId: detail.stockItemId,
        deleted_at: null,
        status: 'stok', // Hanya ambil yang statusnya 'stok'
        OR: search
          ? [
              { barcode: { contains: search } },
              { model: { contains: search } },
              { note: { contains: search } }
            ]
          : undefined
      },
      select: {
        id: true,
        barcode: true,
        model: true,
        note: true,
        quantity: true,
        status: true
      },
      orderBy: { barcode: 'asc' }
    })

    const formatted = items.map(item => ({
      id: item.id,
      barcode: item.barcode ?? '',
      model: item.model ?? '',
      note: item.note ?? '',
      quantity: item.quantity,
      status: item.status,
      isMissing: false, // Default semua tidak hilang
      isSold: false,
      isStockOut: false
    }))

    return NextResponse.json({ success: true, data: formatted })
  } catch (error) {
    console.error('Error fetching barcode list:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
