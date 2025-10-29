import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(req: NextRequest) {
  const code = new URL(req.url).searchParams.get('code')
  if (!code) return NextResponse.json({ success: false, error: 'Barcode required' })

  const item = await prisma.stockInboundDetail.findFirst({
    where: { barcode: code, deleted_at: null },
    include: {
      stockItem: {
        include: { item_type: true, kadar: true }
      }
    }
  })

  if (!item)
    return NextResponse.json({ success: false, error: 'Barang tidak ditemukan' }, { status: 404 })

  return NextResponse.json({ success: true, data: item })
}
