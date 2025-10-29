import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const inbound = await prisma.stockInbound.findUnique({
      where: { id: params.id },
      include: {
        supplier: true,
        itemInputType: true,
        createdBy: true,
        details: {
          include: { stockItem: true }
        }
      }
    })

    if (!inbound) {
      return NextResponse.json({ success: false, error: 'Data tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: inbound })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
