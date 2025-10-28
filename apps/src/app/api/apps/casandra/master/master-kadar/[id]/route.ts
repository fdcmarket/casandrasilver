import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { prisma } from '../../../../../../../libs/prisma'

// GET - Get single kadar by ID
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const kadar = await prisma.masterKadar.findUnique({
      where: { id: params.id }
    })

    if (!kadar) {
      return NextResponse.json({ success: false, error: 'Data kadar tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: kadar })
  } catch (error) {
    console.error('Error fetching master kadar:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update kadar
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { code, rate, price } = await request.json()

    // Validation
    if (!code || !rate || !price) {
      return NextResponse.json({ success: false, error: 'Semua field harus diisi' }, { status: 400 })
    }

    if (rate < 0 || rate > 100) {
      return NextResponse.json({ success: false, error: 'Kadar harus antara 0-100%' }, { status: 400 })
    }

    // Check if code already exists (excluding current item)
    const existingKadar = await prisma.masterKadar.findFirst({
      where: {
        code,
        id: { not: params.id }
      }
    })

    if (existingKadar) {
      return NextResponse.json({ success: false, error: 'Kode kadar sudah ada' }, { status: 400 })
    }

    // Update kadar
    const updatedKadar = await prisma.masterKadar.update({
      where: { id: params.id },
      data: {
        code,
        rate,
        price: parseFloat(price)
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedKadar,
      message: 'Data kadar berhasil diperbarui'
    })
  } catch (error) {
    console.error('Error updating master kadar:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Delete kadar
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Check if kadar exists
    const existingKadar = await prisma.masterKadar.findUnique({
      where: { id: params.id },
      include: {
        items: true,
        stockItems: true
      }
    })

    if (!existingKadar) {
      return NextResponse.json({ success: false, error: 'Data kadar tidak ditemukan' }, { status: 404 })
    }

    // Check if kadar is used in items
    if (existingKadar.items.length > 0 || existingKadar.stockItems.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Tidak dapat menghapus kadar karena sudah digunakan dalam data item atau stok'
        },
        { status: 400 }
      )
    }

    // Delete kadar
    await prisma.masterKadar.delete({
      where: { id: params.id }
    })

    return NextResponse.json({
      success: true,
      message: 'Data kadar berhasil dihapus'
    })
  } catch (error) {
    console.error('Error deleting master kadar:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
