import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../libs/prisma'

export async function POST(request: NextRequest) {
  try {
    const { 
      code, 
      date, 
      customerId, 
      description, 
      dpAmount, 
      totalAmount, 
      status, 
      createdByEmail,
      // Tambahan field pembayaran DP
      dpPaymentTypeId,
      dpBankId,
      dpPaidAmount,
      paymentDate
    } = await request.json()

    // Validate required fields
    if (!code || !date || !customerId || !createdByEmail || !totalAmount) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing required fields',
          details: {
            code: !code,
            date: !date,
            customerId: !customerId,
            createdByEmail: !createdByEmail,
            totalAmount: !totalAmount
          }
        },
        { status: 400 }
      )
    }

    // Find user by email to get the ID
    const user = await prisma.user.findUnique({
      where: { email: createdByEmail },
      select: { id: true }
    })

    if (!user) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'User not found',
          email: createdByEmail
        },
        { status: 404 }
      )
    }

    // Check if order code already exists
    const existingOrder = await prisma.order.findFirst({
      where: { 
        code: code,
        deleted_at: null
      }
    })

    if (existingOrder) {
      return NextResponse.json(
        { success: false, error: 'Kode pesanan sudah digunakan' },
        { status: 400 }
      )
    }

    // Check if customer exists
    const customer = await prisma.customer.findUnique({
      where: { id: customerId }
    })

    if (!customer) {
      return NextResponse.json(
        { success: false, error: 'Customer tidak ditemukan' },
        { status: 400 }
      )
    }

    // Validasi payment type DP jika ada
    if (dpPaymentTypeId) {
      const paymentType = await prisma.masterJenisPembayaran.findUnique({
        where: { 
          id: dpPaymentTypeId,
          deleted_at: null
        }
      })

      if (!paymentType) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Jenis pembayaran DP tidak valid'
          },
          { status: 400 }
        )
      }

      // Jika payment type adalah transfer, validasi bank
      if (paymentType.isTransfer && !dpBankId) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Bank harus dipilih untuk pembayaran DP transfer'
          },
          { status: 400 }
        )
      }

      // Validasi bank jika dipilih
      if (dpBankId) {
        const bank = await prisma.masterBank.findUnique({
          where: { 
            id: dpBankId,
            deleted_at: null
          }
        })

        if (!bank) {
          return NextResponse.json(
            { 
              success: false, 
              error: 'Bank DP tidak valid'
            },
            { status: 400 }
          )
        }
      }
    }

    // Validasi jumlah DP tidak melebihi total
    const dpAmountNum = Number(dpAmount) || 0
    const totalAmountNum = Number(totalAmount) || 0
    
    if (dpAmountNum > totalAmountNum) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Jumlah DP tidak boleh melebihi total harga'
        },
        { status: 400 }
      )
    }

    // Create order data - gunakan field ID langsung, bukan relation connect
    const orderData: any = {
      code,
      date: new Date(date),
      customerId,
      description: description || null,
      dpAmount: dpAmountNum,
      totalAmount: totalAmountNum,
      status: status || 'antrian',
      createdById: user.id,
    }

    // Tambahkan field payment jika ada
    if (dpPaymentTypeId) {
      orderData.dpPaymentTypeId = dpPaymentTypeId
    }

    if (dpBankId) {
      orderData.dpBankId = dpBankId
    }

    if (dpPaidAmount && dpPaidAmount > 0) {
      orderData.dpPaidAmount = Number(dpPaidAmount)
      orderData.paymentDate = paymentDate ? new Date(paymentDate) : new Date()
    }

    const order = await prisma.order.create({
      data: orderData,
      include: {
        customer: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        dpPaymentType: {
          select: {
            id: true,
            code: true,
            name: true,
            isTransfer: true
          }
        },
        dpBank: {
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

    return NextResponse.json({
      success: true,
      message: 'Order created successfully',
      data: order
    })

  } catch (error: any) {
    console.error('Error creating order:', error)
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: 'Kode pesanan sudah digunakan' },
        { status: 400 }
      )
    }
    
    if (error.code === 'P2003') {
      return NextResponse.json(
        { success: false, error: 'Data referensi tidak valid' },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        //details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    )
  }
}
