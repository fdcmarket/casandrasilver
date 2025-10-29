// src/app/api/apps/casandra/stock-opname/[id]/approve/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    let bodyText = await req.text()
    console.log('📦 Raw body:', bodyText)

    if (!bodyText) {
      return NextResponse.json({ success: false, error: 'Empty body' }, { status: 400 })
    }

    const body = JSON.parse(bodyText)
    console.log('✅ Parsed body:', body)

    const { userEmail } = body
    if (!userEmail) {
      return NextResponse.json({ success: false, error: 'Missing userEmail' }, { status: 400 })
    }

    const user = await prisma.user.findUnique({ where: { email: userEmail ?? '' } })
    if (!user) return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })

    // 🔍 Ambil semua detail dengan hasil barcodeCheck
    const details = await prisma.stockOpnameDetail.findMany({
      where: { stockOpnameId: params.id },
      select: { id: true, barcodeCheck: true },
    })

    for (const detail of details) {
      const items = (detail.barcodeCheck as any)?.items || []
      for (const item of items) {
        let newStatus = 'stok'
        let newQuantity = 1

        if (item.isMissing) {
          newStatus = 'barang_hilang'
          newQuantity = 0
        } else if (item.isSold) {
          newStatus = 'barang_terjual'
          newQuantity = 0
        }

        await prisma.item.update({
          where: { id: item.id },
          data: { quantity: newQuantity, status: newStatus },
        })
      }
    }

    await prisma.stockOpname.update({
      where: { id: params.id },
      data: { status: 'approved', approvedAt: new Date(), approvedById: user.id },
    })

    await prisma.stockOpnameHistory.create({
      data: {
        stockOpnameId: params.id,
        action: 'approve',
        performedById: user.id,
        notes: `Stock opname disetujui oleh ${user.name || user.email}`,
      },
    })

    return NextResponse.json({ success: true, message: 'Stock opname approved successfully' })
  } catch (error) {
    console.error('Error approving opname:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
