import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      receivable_id, 
      amount_paid, 
      payment_date, 
      note,
      image_path_url,
      created_by_id 
    } = body
    const user = await prisma.user.findUnique({
      where: { email: created_by_id },
      select: { id: true }
    })
    const payment = await prisma.receivablePayment.create({
      data: {
        receivable_id,
        amount_paid: parseFloat(amount_paid),
        payment_date: new Date(payment_date),
        note,
        image_path_url,
        created_by_id : user.id
      },
      include: {
        receivable: {
          include: {
            payments: true
          }
        }
      }
    })
  

    // Update receivable status if fully paid
    const receivable = await prisma.receivable.findUnique({
      where: { id: receivable_id },
      include: { payments: true }
    })

    if (receivable) {
      const totalPaid = receivable.payments.reduce((sum, p) => sum + Number(p.amount_paid), 0)
      const totalAmount = Number(receivable.amount)
      
      if (totalPaid >= totalAmount) {
        await prisma.receivable.update({
          where: { id: receivable_id },
          data: { status: 'paid' }
        })
      } else if (totalPaid > 0) {
        await prisma.receivable.update({
          where: { id: receivable_id },
          data: { status: 'partial' }
        })
      }
    }

    return NextResponse.json({
      success: true,
      data: payment,
      message: 'Pembayaran piutang berhasil dicatat'
    })
  } catch (error) {
    console.error('Error creating payment:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Gagal mencatat pembayaran',
        //details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    )
  }
}