import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    // Ambil stockInboundDetail + item
    const details = await prisma.stockInboundDetail.findMany({
      where: { stockInboundId: id },
      include: {
        stockItem: true,
      }
    })

    // Format data untuk print
    const result = details.map(d => ({
      barcode: d.barcode || '',
      name: d.model || d.stockItem?.name || 'Perhiasan',
      weight: d.weight?.toString() || '',
      price: d.stockItem?.price?.toString() || '' // kalau ada kolom harga
    }))

    return NextResponse.json({ success: true, data: result })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
