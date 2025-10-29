import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { userEmail, inboundId, details } = body

    // Cari user
    const user = await prisma.user.findUnique({
      where: { email: userEmail }
    })
    if (!user) {
      return NextResponse.json({ success: false, error: 'User tidak ditemukan' }, { status: 400 })
    }

    // Loop setiap detail yang diprint
    const logs = []
    for (const d of details) {
      // Cari log existing
      const existing = await prisma.barcodePrintLog.findFirst({
        where: {
          stockInboundId: inboundId,
          stockDetailId: d.stockDetailId,
          itemId: d.itemId,
          userId: user.id
        }
      })

      if (existing) {
        // Kalau sudah pernah print → increment count
        const updated = await prisma.barcodePrintLog.update({
          where: { id: existing.id },
          data: {
            printCount: { increment: 1 },
            printedAt: new Date()
          }
        })
        logs.push(updated)
      } else {
        // Kalau baru pertama print → insert
        const created = await prisma.barcodePrintLog.create({
          data: {
            stockInboundId: inboundId,
            stockDetailId: d.stockDetailId,
            itemId: d.itemId,
            linkId: d.linkId || null,
            userId: user.id,
            printCount: 1
          }
        })
        logs.push(created)
      }
    }

    return NextResponse.json({ success: true, logs })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
