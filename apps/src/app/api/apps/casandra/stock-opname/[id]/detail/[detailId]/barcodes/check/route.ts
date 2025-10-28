// src/app/api/apps/casandra/stock-opname/[id]/detail/[detailId]/barcode-check/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../../../../libs/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string; detailId: string } }
) {
  try {
    const body = await request.json()
    const { userEmail, items } = body // items: [{ id, barcode, isMissing, isSold }]

    if (!Array.isArray(items)) {
      return NextResponse.json({ success: false, error: 'Invalid data format' }, { status: 400 })
    }

    // 🔍 Cari user
    const user = await prisma.user.findUnique({ where: { email: userEmail ?? '' } })
    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }

    // 💾 Simpan hasil scan ke JSON
    await prisma.stockOpnameDetail.update({
      where: { id: params.detailId },
      data: {
        barcodeCheck: {
          scannedAt: new Date(),
          scannedBy: userEmail,
          items, // simpan semua hasil check
        },
        inputById: user.id,
        inputAt: new Date(),
      },
    })

    // 🧮 Hitung total aktual & variance
    const totalSystem =
      (await prisma.stockOpnameDetail.findUnique({
        where: { id: params.detailId },
        select: { systemQuantity: true },
      }))?.systemQuantity || 0

    const totalAktual = items.filter(i => !i.isMissing && !i.isSold).length
    const variance = totalSystem - totalAktual

    // 💾 Update detail
    await prisma.stockOpnameDetail.update({
      where: { id: params.detailId },
      data: {
        actualQuantity: totalAktual,
        variance: variance,
      },
    })

    // 📊 Recalculate summary untuk opname induk
    const aggregate = await prisma.stockOpnameDetail.aggregate({
      _sum: {
        actualQuantity: true,
        actualWeight: true,
      },
      where: { stockOpnameId: params.id },
    })

    const actualTotalQuantity = aggregate._sum.actualQuantity ?? 0
    const actualTotalWeight = aggregate._sum.actualWeight ?? 0

    await prisma.stockOpname.update({
      where: { id: params.id },
      data: {
        actualTotalQuantity,
        actualTotalWeight,
      },
    })

    // 📜 Log aktivitas
    await prisma.stockOpnameHistory.create({
      data: {
        stockOpnameId: params.id,
        action: 'barcode_check',
        performedById: user.id,
        notes: `User ${user.name || user.email} melakukan barcode check (${items.length} item) pada detail ${params.detailId}`,
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Barcode check saved and stock opname updated successfully',
      totalAktual,
      actualTotalQuantity,
      actualTotalWeight,
    })
  } catch (error) {
    console.error('Error saving barcode check:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
