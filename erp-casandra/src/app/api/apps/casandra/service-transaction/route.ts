import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit
    const sortBy = searchParams.get('sortBy') || 'created_at'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    const search = searchParams.get('search') || ''

    const where: any = {
      deleted_at: null,
      OR: search
        ? [
            { code: { contains: search, mode: 'insensitive' } },
            { customer_name: { contains: search, mode: 'insensitive' } },
            { item_name: { contains: search, mode: 'insensitive' } },
            { service_type: { contains: search, mode: 'insensitive' } }
          ]
        : undefined
    }

    const totalCount = await prisma.serviceTransaction.count({ where })

    const data = await prisma.serviceTransaction.findMany({
      where,
      include: {
        created_by: { select: { id: true, name: true } },
        paymentType: { select: { id: true, name: true, code: true } },
        bank: { select: { id: true, name: true, accountNo: true } }
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit
    })

    return NextResponse.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      code, 
      date, 
      customer_id, 
      service_type, 
      item_name, 
      amount, 
      description, 
      created_by_email,
      // Tambahan field pembayaran
      paymentTypeId,
      bankId,
      paidAmount,
      paymentDate
    } = body

    if (!code  || !service_type || !amount) {
      return NextResponse.json({ success: false, error: 'Data tidak lengkap' }, { status: 400 })
    }

    // Validasi payment type jika ada
    if (paymentTypeId) {
      const paymentType = await prisma.masterJenisPembayaran.findUnique({
        where: { 
          id: paymentTypeId,
          deleted_at: null
        }
      })

      if (!paymentType) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Jenis pembayaran tidak valid' 
          },
          { status: 400 }
        )
      }

      // Jika payment type adalah transfer, validasi bank
      if (paymentType.isTransfer && !bankId) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Bank harus dipilih untuk pembayaran transfer' 
          },
          { status: 400 }
        )
      }

      // Validasi bank jika dipilih
      if (bankId) {
        const bank = await prisma.masterBank.findUnique({
          where: { 
            id: bankId,
            deleted_at: null
          }
        })

        if (!bank) {
          return NextResponse.json(
            { 
              success: false, 
              error: 'Bank tidak valid' 
            },
            { status: 400 }
          )
        }
      }
    }

    const customer_name = await prisma.customer.findUnique({ where : { id: customer_id } }).then(customer => customer?.name)
    const created_by_id = await prisma.user.findUnique({ where : { email: created_by_email } }).then(user => user?.id)

    if (!created_by_id) {
      return NextResponse.json(
        { success: false, error: 'User tidak ditemukan' },
        { status: 404 }
      )
    }

    // Hitung change amount jika ada paidAmount
    const amountNum = Number(amount)
    const paidAmountNum = Number(paidAmount) || 0
    const changeAmount = paidAmountNum > 0 ? Math.max(0, paidAmountNum - amountNum) : 0

    // Data untuk service transaction
    const serviceTransactionData: any = {
      code,
      date: new Date(date),
      customer_id: customer_id || null,
      service_type,
      item_name: item_name || null,
      amount: amountNum,
      description: description || null,
      created_by_id,
      // Payment fields
      ...(paymentTypeId && { paymentTypeId }),
      ...(bankId && { bankId }),
      ...(paidAmountNum > 0 && {
        paidAmount: paidAmountNum,
        changeAmount: changeAmount,
        paymentDate: paymentDate ? new Date(paymentDate) : new Date()
      })
    }

    const created = await prisma.serviceTransaction.create({
      data: serviceTransactionData,
      include: {
        paymentType: {
          select: {
            id: true,
            code: true,
            name: true,
            isTransfer: true
          }
        },
        bank: {
          select: {
            id: true,
            code: true,
            name: true,
            accountNo: true,
            accountName: true
          }
        }
      }
    })

    // Auto insert ke cashflow
    const customerLabel = customer_name || 'Guest'
    await prisma.cashFlow.create({
      data: {
        code: `CF${code}`,
        type: 'income',
        amount: amountNum,
        description: `Transaksi servis (${service_type}) - ${customerLabel}`,
        created_by_id
      }
    })

    return NextResponse.json({ 
      success: true, 
      data: created,
      paymentSummary: {
        amount: amountNum,
        paidAmount: paidAmountNum,
        changeAmount: changeAmount
      }
    })
  } catch (error: any) {
    console.error(error)
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: 'Kode transaksi sudah digunakan' },
        { status: 400 }
      )
    }
    
    if (error.code === 'P2003') {
      return NextResponse.json(
        { success: false, error: 'Data referensi tidak valid' },
        { status: 400 }
      )
    }

    return NextResponse.json({ success: false, error: 'Gagal menyimpan data' }, { status: 500 })
  }
}

// Tambahkan juga endpoint untuk update
export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    
    if (!id) {
      return NextResponse.json({ success: false, error: 'ID tidak ditemukan' }, { status: 400 })
    }

    const body = await request.json()
    const { 
      code, 
      date, 
      customer_id, 
      service_type, 
      item_name, 
      amount, 
      description,
      // Tambahan field pembayaran
      paymentTypeId,
      bankId,
      paidAmount,
      paymentDate
    } = body

    if (!code  || !service_type || !amount) {
      return NextResponse.json({ success: false, error: 'Data tidak lengkap' }, { status: 400 })
    }

    // Check if transaction exists
    const existingTransaction = await prisma.serviceTransaction.findUnique({
      where: { id }
    })

    if (!existingTransaction) {
      return NextResponse.json({ success: false, error: 'Transaksi tidak ditemukan' }, { status: 404 })
    }

    // Validasi payment type jika ada
    if (paymentTypeId) {
      const paymentType = await prisma.masterJenisPembayaran.findUnique({
        where: { 
          id: paymentTypeId,
          deleted_at: null
        }
      })

      if (!paymentType) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Jenis pembayaran tidak valid' 
          },
          { status: 400 }
        )
      }

      if (paymentType.isTransfer && !bankId) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Bank harus dipilih untuk pembayaran transfer' 
          },
          { status: 400 }
        )
      }

      if (bankId) {
        const bank = await prisma.masterBank.findUnique({
          where: { 
            id: bankId,
            deleted_at: null
          }
        })

        if (!bank) {
          return NextResponse.json(
            { 
              success: false, 
              error: 'Bank tidak valid' 
            },
            { status: 400 }
          )
        }
      }
    }

    const customer_name = await prisma.customer.findUnique({ where : { id: customer_id } }).then(customer => customer?.name)
    const amountNum = Number(amount)
    const paidAmountNum = Number(paidAmount) || 0
    const changeAmount = paidAmountNum > 0 ? Math.max(0, paidAmountNum - amountNum) : 0

    const updateData: any = {
      code,
      date: new Date(date),
      customer_id: customer_id || null,
      service_type,
      item_name: item_name || null,
      amount: amountNum,
      description: description || null,
      // Payment fields
      ...(paymentTypeId && { paymentTypeId }),
      ...(bankId && { bankId }),
      ...(paidAmountNum > 0 ? {
        paidAmount: paidAmountNum,
        changeAmount: changeAmount,
        paymentDate: paymentDate ? new Date(paymentDate) : new Date()
      } : {
        paidAmount: null,
        changeAmount: null,
        paymentDate: null
      })
    }

    const updated = await prisma.serviceTransaction.update({
      where: { id },
      data: updateData,
      include: {
        paymentType: {
          select: {
            id: true,
            code: true,
            name: true,
            isTransfer: true
          }
        },
        bank: {
          select: {
            id: true,
            code: true,
            name: true,
            accountNo: true,
            accountName: true
          }
        }
      }
    })

    // Update cashflow jika diperlukan
    // (Anda mungkin perlu menambahkan logika untuk update cashflow di sini)

    return NextResponse.json({ 
      success: true, 
      data: updated,
      paymentSummary: {
        amount: amountNum,
        paidAmount: paidAmountNum,
        changeAmount: changeAmount
      }
    })
  } catch (error: any) {
    console.error(error)
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: 'Kode transaksi sudah digunakan' },
        { status: 400 }
      )
    }
    
    if (error.code === 'P2025') {
      return NextResponse.json(
        { success: false, error: 'Transaksi tidak ditemukan' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: false, error: 'Gagal mengupdate data' }, { status: 500 })
  }
}
