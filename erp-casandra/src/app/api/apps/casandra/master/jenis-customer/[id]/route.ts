import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { prisma } from '../../../../../../../libs/prisma'

// GET - Get single jenis pelanggan by ID
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const jenisPelanggan = await prisma.masterCustomerType.findUnique({
      where: { id: params.id }
    })

    if (!jenisPelanggan) {
      return NextResponse.json({ success: false, error: 'Data jenis pelanggan tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: jenisPelanggan })
  } catch (error) {
    console.error('Error fetching Master Jenis Pelanggan:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update jenisPelanggan
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { code, name } = await request.json()

    // Validation
    if (!code || !name ) {
      return NextResponse.json({ success: false, error: 'Semua field harus diisi' }, { status: 400 })
    }

    // Check if code already exists (excluding current item)
    const existingjenisPelanggan = await prisma.masterCustomerType.findFirst({
      where: {
        code,
        id: { not: params.id }
      }
    })

    if (existingjenisPelanggan) {
      return NextResponse.json({ success: false, error: 'Kode Jenis Pelanggan sudah ada' }, { status: 400 })
    }

    // Update jenisPelanggan
    const updatedjenisPelanggan = await prisma.masterCustomerType.update({
      where: { id: params.id },
      data: {
        code,
        name
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedjenisPelanggan,
      message: 'Data jenis pelanggan berhasil diperbarui'
    })
  } catch (error) {
    console.error('Error updating Master Jenis Pelanggan:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Delete jenisPelanggan
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // // Check if jenis pelanggan exists
    // const existingjenisPelanggan = await prisma.masterCustomerType.findUnique({
    //   where: { id: params.id },
    //   include: {
    //     items: true,
    //     stockItems: true
    //   }
    // })

    // if (!existingjenisPelanggan) {
    //   return NextResponse.json({ success: false, error: 'Data jenis pelanggan tidak ditemukan' }, { status: 404 })
    // }

    // // Check if jenis pelanggan is used in items
    // if (existingjenisPelanggan.items.length > 0 || existingjenisPelanggan.stockItems.length > 0) {
    //   return NextResponse.json(
    //     {
    //       success: false,
    //       error: 'Tidak dapat menghapus jenis pelanggan karena sudah digunakan dalam data item atau stok'
    //     },
    //     { status: 400 }
    //   )
    // }

    // Delete jenisPelanggan
    await prisma.masterCustomerType.delete({
      where: { id: params.id }
    })

    return NextResponse.json({
      success: true,
      message: 'Data jenis pelanggan berhasil dihapus'
    })
  } catch (error) {
    console.error('Error deleting Master Jenis Pelanggan:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
