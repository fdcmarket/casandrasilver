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

    const bank = await prisma.masterBank.findFirst({
      where: { id, deleted_at: null },
      include: {
        paymentType: {
          select: {
            id: true,
            code: true,
            name: true,
            isTransfer: true
          }
        }
      }
    })

    if (!bank) {
      return NextResponse.json(
        { success: false, error: 'Bank tidak ditemukan' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: bank })
  } catch (error) {
    console.error('Error fetching bank:', error)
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
    const { code, name, accountNo, accountName, paymentTypeId } = body

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID is required' },
        { status: 400 }
      )
    }

    // Validate required fields
    if (!code || !name || !accountNo || !accountName || !paymentTypeId) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Semua field harus diisi: code, name, accountNo, accountName, paymentTypeId' 
        },
        { status: 400 }
      )
    }

    // Check if bank exists
    const existingBank = await prisma.masterBank.findFirst({
      where: { id, deleted_at: null }
    })

    if (!existingBank) {
      return NextResponse.json(
        { success: false, error: 'Bank tidak ditemukan' },
        { status: 404 }
      )
    }

    // Check if code already exists (excluding current record)
    if (code !== existingBank.code) {
      const existingCode = await prisma.masterBank.findFirst({
        where: { code, id: { not: id }, deleted_at: null }
      })

      if (existingCode) {
        return NextResponse.json(
          { success: false, error: 'Kode bank sudah digunakan' },
          { status: 400 }
        )
      }
    }

    // Check if account number already exists (excluding current record)
    if (accountNo !== existingBank.accountNo) {
      const existingAccountNo = await prisma.masterBank.findFirst({
        where: { accountNo, id: { not: id }, deleted_at: null }
      })

      if (existingAccountNo) {
        return NextResponse.json(
          { success: false, error: 'Nomor rekening sudah digunakan' },
          { status: 400 }
        )
      }
    }

    // Check if payment type exists and is transfer type
    const paymentType = await prisma.masterJenisPembayaran.findFirst({
      where: { id: paymentTypeId, deleted_at: null }
    })

    if (!paymentType) {
      return NextResponse.json(
        { success: false, error: 'Jenis pembayaran tidak ditemukan' },
        { status: 400 }
      )
    }

    // Only allow banks for transfer payment types
    if (!paymentType.isTransfer) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Bank hanya bisa diupdate untuk jenis pembayaran transfer' 
        },
        { status: 400 }
      )
    }

    const updatedBank = await prisma.masterBank.update({
      where: { id },
      data: {
        code,
        name,
        accountNo,
        accountName,
        paymentTypeId,
        updated_at: new Date()
      },
      include: {
        paymentType: {
          select: {
            id: true,
            code: true,
            name: true,
            isTransfer: true
          }
        }
      }
    })

    return NextResponse.json({ success: true, data: updatedBank })
  } catch (error) {
    console.error('Error updating bank:', error)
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

    // Check if bank exists
    const existingBank = await prisma.masterBank.findFirst({
      where: { id, deleted_at: null }
    })

    if (!existingBank) {
      return NextResponse.json(
        { success: false, error: 'Bank tidak ditemukan' },
        { status: 404 }
      )
    }

    // Check if bank is used in any transactions
    const usedInSales = await prisma.sale.count({
      where: { bankId: id, deleted_at: null }
    })

    const usedInPurchases = await prisma.purchase.count({
      where: { bankId: id, deleted_at: null }
    })

    const usedInServiceTransactions = await prisma.serviceTransaction.count({
      where: { bankId: id, deleted_at: null }
    })

    const usedInOrders = await prisma.order.count({
      where: { dpBankId: id, deleted_at: null }
    })

    if (usedInSales > 0 || usedInPurchases > 0 || usedInServiceTransactions > 0 || usedInOrders > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Tidak dapat menghapus bank karena sudah digunakan dalam transaksi' 
        },
        { status: 400 }
      )
    }

    // Soft delete
    await prisma.masterBank.update({
      where: { id },
      data: { deleted_at: new Date() }
    })

    return NextResponse.json({ success: true, message: 'Bank berhasil dihapus' })
  } catch (error) {
    console.error('Error deleting bank:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
