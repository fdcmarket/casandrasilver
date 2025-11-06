import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../libs/prisma'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      name, 
      description, 
      amount, 
      dueDate,
      created_by_id 
    } = body

    // Generate automatic code
    const latestReceivable = await prisma.receivable.findFirst({
      orderBy: { created_at: 'desc' },
      where: { id: { startsWith: 'HT' } }
    })

    let nextNumber = 1
    if (latestReceivable?.id) {
      const lastNumber = parseInt(latestReceivable.id.replace('HT', '')) || 0
      nextNumber = lastNumber + 1
    }

    const id = `HT${nextNumber.toString().padStart(6, '0')}`
     // Find user by email to get the ID
     const user = await prisma.user.findUnique({
      where: { email: created_by_id },
      select: { id: true }
    })
    const created_by_email_id = user ? user.id : null
    const receivable = await prisma.receivable.create({
      data: {
        id,
        name,
        description,
        amount: parseFloat(amount),
        dueDate: new Date(dueDate),
        created_by_id: created_by_email_id,
        status: 'unpaid'
      },
      include: {
        created_by: true
      }
    })

    return NextResponse.json({
      success: true,
      data: receivable,
      message: 'Piutang berhasil ditambahkan'
    })
  } catch (error) {
    console.error('Error creating receivable:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Gagal menambahkan piutang',
        //details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    )
  }
}