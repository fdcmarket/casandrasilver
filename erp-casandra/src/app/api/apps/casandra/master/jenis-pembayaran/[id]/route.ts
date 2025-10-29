import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

interface RouteParams {
  params: {
    id: string
  }
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = params

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID is required' },
        { status: 400 }
      )
    }

    const paymentType = await prisma.masterJenisPembayaran.findFirst({
      where: { id, deleted_at: null }
    })

    if (!paymentType) {
      return NextResponse.json(
        { success: false, error: 'Jenis Pembayaran tidak ditemukan' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: paymentType })
  } catch (error) {
    console.error('Error fetching payment type:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = params
    const body = await request.json()
    const { code, name, isTransfer } = body

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID is required' },
        { status: 400 }
      )
    }

    // Check if payment type exists
    const existingPaymentType = await prisma.masterJenisPembayaran.findFirst({
      where: { id, deleted_at: null }
    })

    if (!existingPaymentType) {
      return NextResponse.json(
        { success: false, error: 'Jenis Pembayaran tidak ditemukan' },
        { status: 404 }
      )
    }

    // Check if code already exists (excluding current record)
    if (code !== existingPaymentType.code) {
      const existingCode = await prisma.masterJenisPembayaran.findFirst({
        where: { code, id: { not: id }, deleted_at: null }
      })

      if (existingCode) {
        return NextResponse.json(
          { success: false, error: 'Kode sudah digunakan' },
          { status: 400 }
        )
      }
    }

    const updatedPaymentType = await prisma.masterJenisPembayaran.update({
      where: { id },
      data: {
        code,
        name,
        isTransfer,
        updated_at: new Date()
      }
    })

    return NextResponse.json({ success: true, data: updatedPaymentType })
  } catch (error) {
    console.error('Error updating payment type:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = params

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID is required' },
        { status: 400 }
      )
    }

    // Check if payment type exists
    const existingPaymentType = await prisma.masterJenisPembayaran.findFirst({
      where: { id, deleted_at: null }
    })

    if (!existingPaymentType) {
      return NextResponse.json(
        { success: false, error: 'Jenis Pembayaran tidak ditemukan' },
        { status: 404 }
      )
    }

    // Soft delete
    await prisma.masterJenisPembayaran.update({
      where: { id },
      data: { deleted_at: new Date() }
    })

    return NextResponse.json({ success: true, message: 'Jenis Pembayaran berhasil dihapus' })
  } catch (error) {
    console.error('Error deleting payment type:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
