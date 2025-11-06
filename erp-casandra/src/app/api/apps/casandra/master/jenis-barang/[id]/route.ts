import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { prisma } from '../../../../../../../libs/prisma'

// GET - Get single jenisBarang by ID
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const jenisBarang = await prisma.masterItemType.findUnique({
      where: { id: params.id }
    })

    if (!jenisBarang) {
      return NextResponse.json({ success: false, error: 'Data jenisBarang tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: jenisBarang })
  } catch (error) {
    console.error('Error fetching Master Jenis Barang:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update jenisBarang
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { code, name } = await request.json()

    // Validation
    if (!code || !name ) {
      return NextResponse.json({ success: false, error: 'Semua field harus diisi' }, { status: 400 })
    }

    // Check if code already exists (excluding current item)
    const existingjenisBarang = await prisma.masterItemType.findFirst({
      where: {
        code,
        id: { not: params.id }
      }
    })

    if (existingjenisBarang) {
      return NextResponse.json({ success: false, error: 'Kode jenis Barang sudah ada' }, { status: 400 })
    }

    // Update jenisBarang
    const updatedjenisBarang = await prisma.masterItemType.update({
      where: { id: params.id },
      data: {
        code,
        name
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedjenisBarang,
      message: 'Data jenisBarang berhasil diperbarui'
    })
  } catch (error) {
    console.error('Error updating Master Jenis Barang:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Delete jenisBarang
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Check if jenisBarang exists
    const existingjenisBarang = await prisma.masterItemType.findUnique({
      where: { id: params.id },
      include: {
        items: true,
        stockItems: true
      }
    })

    if (!existingjenisBarang) {
      return NextResponse.json({ success: false, error: 'Data jenisBarang tidak ditemukan' }, { status: 404 })
    }

    // Check if jenisBarang is used in items
    if (existingjenisBarang.items.length > 0 || existingjenisBarang.stockItems.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Tidak dapat menghapus jenisBarang karena sudah digunakan dalam data item atau stok'
        },
        { status: 400 }
      )
    }

    // Delete jenisBarang
    await prisma.masterItemType.delete({
      where: { id: params.id }
    })

    return NextResponse.json({
      success: true,
      message: 'Data jenisBarang berhasil dihapus'
    })
  } catch (error) {
    console.error('Error deleting Master Jenis Barang:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
