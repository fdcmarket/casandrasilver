import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { prisma } from '../../../../../../../libs/prisma'

// GET - Get single kadar by ID
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const kadar = await prisma.MasterSupplier.findUnique({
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
    const { name, address, phone, email } = await request.json()

    // Validation
    if (!name  || !phone || !email) {
      return NextResponse.json({ success: false, error: 'Semua field harus diisi' }, { status: 400 })
    }

    // // Check if code already exists (excluding current item)
    // const existingKadar = await prisma.MasterSupplier.findFirst({
    //   where: {
    //     name,
    //     id: { not: params.id }
    //   }
    // })

    // if (existingKadar) {
    //   return NextResponse.json({ success: false, error: 'suppliaer sudah ada' }, { status: 400 })
    // }

    // Update kadar
    const updatedKadar = await prisma.MasterSupplier.update({
      where: { id: params.id },
      data: {
        name,
        address,
        phone,
        email
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedKadar,
      message: 'Data supplier berhasil diperbarui'
    })
  } catch (error) {
    console.error('Error updating supplier:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Delete kadar
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Check if kadar exists
    const existingKadar = await prisma.MasterSupplier.findUnique({
      where: { id: params.id }
    })

    if (!existingKadar) {
      return NextResponse.json({ success: false, error: 'Data supplier tidak ditemukan' }, { status: 404 })
    }

    // // Check if kadar is used in items
    // if (existingKadar.items.length > 0 || existingKadar.stockItems.length > 0) {
    //   return NextResponse.json(
    //     {
    //       success: false,
    //       error: 'Tidak dapat menghapus kadar karena sudah digunakan dalam data item atau stok'
    //     },
    //     { status: 400 }
    //   )
    // }

    // Delete kadar
    await prisma.MasterSupplier.delete({
      where: { id: params.id }
    })

    return NextResponse.json({
      success: true,
      message: 'Data Supplier berhasil dihapus'
    })
  } catch (error) {
    console.error('Error deleting master Supplier:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
