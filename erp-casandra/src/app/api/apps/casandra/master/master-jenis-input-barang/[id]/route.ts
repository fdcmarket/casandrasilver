import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { prisma } from '../../../../../../../libs/prisma'

// GET - Get single JenisInputBarang by ID
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const JenisInputBarang = await prisma.masterItemInputType.findUnique({
      where: { id: params.id }
    })

    if (!JenisInputBarang) {
      return NextResponse.json({ success: false, error: 'Data JenisInputBarang tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: JenisInputBarang })
  } catch (error) {
    console.error('Error fetching Masterjenis input barang:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update JenisInputBarang
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { code, name, description, fee, price } = await request.json()

    // Validasi input
    if (!code || !name) {
      return NextResponse.json(
        { success: false, error: 'Semua field harus diisi' },
        { status: 400 }
      )
    }

    // Cek kode duplikat (kecuali current id)
    const existingJenisInputBarang = await prisma.masterItemInputType.findFirst({
      where: {
        code,
        id: { not: params.id },
      },
    })

    if (existingJenisInputBarang) {
      return NextResponse.json(
        { success: false, error: 'Kode jenis input barang sudah ada' },
        { status: 400 }
      )
    }

    // Ambil data lama (untuk deteksi perubahan harga)
    const oldData = await prisma.masterItemInputType.findUnique({
      where: { id: params.id },
    })

    // Update data master
    const updatedJenisInputBarang = await prisma.masterItemInputType.update({
      where: { id: params.id },
      data: {
        code,
        name,
        description,
        fee,
        price,
      },
    })

    // Jika ada perubahan harga atau fee
    if (
      oldData &&
      (oldData.price !== price || oldData.fee !== fee)
    ) {
      // Update semua item yang berelasi
      await prisma.item.updateMany({
        where: {
          inboundLinks: {
            some: {
              stockDetail: {
                stockInbound: {
                  itemInputTypeId: params.id,
                },
              },
            },
          },
        },
        data: {
          price,
          fee,
          updated_at: new Date(),
        },
      })
    }

    return NextResponse.json({
      success: true,
      data: updatedJenisInputBarang,
      message: 'Data Jenis Input Barang berhasil diperbarui dan harga item terkait disinkronisasi',
    })
  } catch (error) {
    console.error('Error updating MasterItemInputType:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE - Delete JenisInputBarang
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Check if JenisInputBarang exists
    const existingJenisInputBarang = await prisma.masterItemInputType.findUnique({
      where: { id: params.id },
      include: {
        StockInbound: { // ← DIPERBAKI: sesuai dengan nama di schema
          take: 1 // Hanya ambil 1 untuk cek apakah ada relasi
        },
        StockInboundDetail: { // ← DIPERBAKI: sesuai dengan nama di schema
          take: 1 // Hanya ambil 1 untuk cek apakah ada relasi
        }
      }
    })

    if (!existingJenisInputBarang) {
      return NextResponse.json({ success: false, error: 'Data JenisInputBarang tidak ditemukan' }, { status: 404 })
    }

    // Check if JenisInputBarang is used in StockInbound atau StockInboundDetail
    if (existingJenisInputBarang.StockInbound.length > 0 || existingJenisInputBarang.StockInboundDetail.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Tidak dapat menghapus Jenis Input Barang karena sudah digunakan dalam data inbound atau detail inbound'
        },
        { status: 400 }
      )
    }

    // Delete JenisInputBarang
    await prisma.masterItemInputType.delete({
      where: { id: params.id }
    })

    return NextResponse.json({
      success: true,
      message: 'Data Jenis Input Barang berhasil dihapus'
    })
  } catch (error) {
    console.error('Error deleting Masterjenis input barang:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}