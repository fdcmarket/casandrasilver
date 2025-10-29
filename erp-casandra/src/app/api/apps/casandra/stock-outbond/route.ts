import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../libs/prisma'
import { Decimal } from '@prisma/client/runtime/library'

export async function POST(request: NextRequest) {
  try {
    const { code, date, description, createdByEmail, items } = await request.json()

    // Validasi payload
    if (!code || !date || !createdByEmail || !items || items.length === 0) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 })
    }

    // Cari user
    const user = await prisma.user.findUnique({
      where: { email: createdByEmail },
      select: { id: true }
    })

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }

    // Pastikan kode outbound unik
    const existingOutbound = await prisma.stockOutbound.findUnique({
      where: { code }
    })

    if (existingOutbound) {
      return NextResponse.json({ success: false, error: 'Kode stok keluar sudah digunakan' }, { status: 400 })
    }

    // Validasi stok tiap item
    for (const item of items) {
      const existingItem = await prisma.item.findUnique({
        where: { id: item.stockItemId,status:'stok' },
        select: { id: true, quantity: true, weight: true, barcode: true }
      })

      if (!existingItem) {
        return NextResponse.json({ success: false, error: `Item tidak ditemukan: ${item.stockItemId}` }, { status: 404 })
      }

      if (existingItem.quantity < item.quantity) {
        return NextResponse.json({
          success: false,
          error: `Stok tidak cukup untuk item ${existingItem.barcode || existingItem.id}. Sisa: ${existingItem.quantity}, diminta: ${item.quantity}`
        }, { status: 400 })
      }

      // if (item.weight && new Decimal(item.weight).greaterThan(existingItem.weight || 0)) {
      //   return NextResponse.json({
      //     success: false,
      //     error: `Berat tidak cukup untuk item ${existingItem.barcode || existingItem.id}. Sisa: ${existingItem.weight}, diminta: ${item.weight}`
      //   }, { status: 400 })
      // }
    }

    // Transaksi
    const result = await prisma.$transaction(async (tx) => {
      // Insert ke stock_outbound
      const outbound = await tx.stockOutbound.create({
        data: {
          code,
          date: new Date(date),
          description: description || null,
          createdById: user.id
        }
      })

      // Insert ke stock_outbound_details
      await tx.stockOutboundDetail.createMany({
        data: items.map((item: any) => ({
          outboundId: outbound.id,
          stockItemId: item.stockItemCodeId,
          quantity: item.quantity,
          weight: new Decimal(item.weight || 0)
        }))
      })

      // Update stok item
      for (const item of items) {
        await tx.item.update({
          where: { id: item.stockItemId },
          data: {
            quantity: { decrement: item.quantity },
            updated_at: new Date(),
            status: 'stok_keluar'
          }
        })
      }

      return outbound
    })

    return NextResponse.json({
      success: true,
      message: 'Stock outbound created successfully',
      data: result
    })

  } catch (error: any) {
    console.error('Error creating stock outbound:', error)
    return NextResponse.json({ success: false, error: 'Internal server error', details: error.message }, { status: 500 })
  }
}
