import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'
import { v4 as uuidv4 } from 'uuid'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { itemId, stockDetailId, quantity, created_by_email } = body

    if (!itemId && !stockDetailId) {
      return NextResponse.json(
        { success: false, error: 'itemId atau stockDetailId wajib diisi' },
        { status: 400 }
      )
    }

    const user = created_by_email
      ? await prisma.user.findUnique({ where: { email: created_by_email } })
      : null

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User tidak ditemukan' },
        { status: 400 }
      )
    }

    // Cari item terkait
    const item = await prisma.item.findUnique({
      where: { id: itemId },
    })

    if (!item) {
      return NextResponse.json(
        { success: false, error: 'Item tidak ditemukan' },
        { status: 404 }
      )
    }

    // Cek apakah log sudah ada
    const existingLog = await prisma.barcodePrintLog.findFirst({
      where: {
        itemId: item.id,
        ...(stockDetailId ? { stockDetailId } : {}),
      },
    })

    let log
    if (existingLog) {
      log = await prisma.barcodePrintLog.update({
        where: { id: existingLog.id },
        data: {
          printCount: { increment: quantity || 1 },
          lastPrintedAt: new Date(),
        },
      })
    } else {
      log = await prisma.barcodePrintLog.create({
        data: {
          id: uuidv4(),
          itemId: item.id,
          stockDetailId: stockDetailId || null,
          printCount: quantity || 1,
          lastPrintedAt: new Date(),
          createdById: user.id,
        },
      })
    }

    return NextResponse.json({ success: true, data: log })
  } catch (err: any) {
    console.error('Error print barcode:', err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
