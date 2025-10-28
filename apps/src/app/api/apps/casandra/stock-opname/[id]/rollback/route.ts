// src/app/api/apps/casandra/stock-opname/[id]/rollback/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await req.json()
    const { userEmail } = body

    const user = await prisma.user.findUnique({ where: { email: userEmail ?? '' } })
    if (!user) return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })

    // Kembalikan status opname ke draft dan hapus hasil barcodeCheck
    await prisma.stockOpnameDetail.updateMany({
      where: { stockOpnameId: params.id },
      data: { barcodeCheck: null, actualQuantity: null, actualWeight: null },
    })

    await prisma.stockOpname.update({
      where: { id: params.id },
      data: { status: 'draft' },
    })

    await prisma.stockOpnameHistory.create({
      data: {
        stockOpnameId: params.id,
        action: 'rollback',
        performedById: user.id,
        notes: `Stock opname di-rollback oleh ${user.name || user.email}`,
      },
    })

    return NextResponse.json({ success: true, message: 'Stock opname rolled back successfully' })
  } catch (error) {
    console.error('Error rollback opname:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
