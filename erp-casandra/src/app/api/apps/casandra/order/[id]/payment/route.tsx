import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const orderId = params.id
    const { 
      paymentAmount, 
      paymentDate, 
      paymentTypeId, 
      bankId 
    } = await request.json()

    // Validate required fields
    if (!paymentAmount || !paymentDate) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Payment amount and date are required' 
        },
        { status: 400 }
      )
    }

    // Check if order exists
    const existingOrder = await prisma.order.findUnique({
      where: { 
        id: orderId,
        deleted_at: null
      },
      include: {
        dpPaymentType: true,
        dpBank: true
      }
    })

    if (!existingOrder) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Order tidak ditemukan' 
        },
        { status: 404 }
      )
    }

    // Check if order is already cancelled
    if (existingOrder.status === 'batal') {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Tidak dapat memproses pembayaran untuk order yang dibatalkan' 
        },
        { status: 400 }
      )
    }

    // Validate payment type if provided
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

      // Validate bank for transfer payments
      if (paymentType.isTransfer && !bankId) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Bank harus dipilih untuk pembayaran transfer' 
          },
          { status: 400 }
        )
      }

      // Validate bank if provided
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

    const paymentAmountNum = Number(paymentAmount)
    const currentDpAmount = Number(existingOrder.dpAmount) || 0
    const totalAmountNum = Number(existingOrder.totalAmount)
    
    // Calculate new DP amount
    const newDpAmount = currentDpAmount + paymentAmountNum
    
    // Check if payment exceeds total amount
    if (newDpAmount > totalAmountNum) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Jumlah pembayaran melebihi total harga order' 
        },
        { status: 400 }
      )
    }

    // Calculate remaining amount
    const remainingAmount = totalAmountNum - newDpAmount
    
    // Determine new status
    let newStatus = existingOrder.status
    if (remainingAmount === 0) {
      newStatus = 'lunas' // Mark as paid in full
    } else if (newDpAmount > 0 && existingOrder.status === 'antrian') {
      newStatus = 'antrian' // Still in queue with DP
    }

    // Update order with payment information
    const updateData: any = {
      dpAmount: newDpAmount,
      status: newStatus,
      paymentDate: new Date(paymentDate)
    }

    // Only update payment type and bank if this is the first payment
    // or if we want to override the existing payment method
    if (paymentTypeId && (!existingOrder.dpPaymentTypeId || paymentTypeId !== existingOrder.dpPaymentTypeId)) {
      updateData.dpPaymentTypeId = paymentTypeId
    }

    if (bankId && (!existingOrder.dpBankId || bankId !== existingOrder.dpBankId)) {
      updateData.dpBankId = bankId
    }

    // If this payment makes the order fully paid, set dpPaidAmount to total DP collected
    if (remainingAmount === 0) {
      updateData.dpPaidAmount = newDpAmount
    }

    const updatedOrder = await prisma.order.update({
      where: { id: orderId },
      data: updateData,
      include: {
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
            no_member: true
          }
        },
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

    // // Create payment history record
    // await prisma.orderPaymentHistory.create({
    //   data: {
    //     orderId: orderId,
    //     paymentAmount: paymentAmountNum,
    //     paymentDate: new Date(paymentDate),
    //     paymentTypeId: paymentTypeId || existingOrder.dpPaymentTypeId,
    //     bankId: bankId || existingOrder.dpBankId,
    //     remainingAmount: remainingAmount
    //   }
    // })

    return NextResponse.json({
      success: true,
      message: 'Pembayaran berhasil diproses',
      data: {
        ...updatedOrder,
        remainingAmount: remainingAmount,
        paymentProcessed: paymentAmountNum,
        previousDpAmount: currentDpAmount,
        newDpAmount: newDpAmount
      }
    })

  } catch (error: any) {
    console.error('Error processing payment:', error)
    
    if (error.code === 'P2025') {
      return NextResponse.json(
        { success: false, error: 'Order tidak ditemukan' },
        { status: 404 }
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
