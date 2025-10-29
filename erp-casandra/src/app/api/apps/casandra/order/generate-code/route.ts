import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    // Find the latest order to get the next number
    const latestOrder = await prisma.order.findFirst({
      orderBy: { code: 'desc' },
      select: { code: true }
    })

    let nextNumber = 1

    if (latestOrder && latestOrder.code.startsWith('ORD')) {
      const numericPart = latestOrder.code.replace('ORD', '')
      const currentNumber = parseInt(numericPart, 10)
      
      if (!isNaN(currentNumber)) {
        nextNumber = currentNumber + 1
      }
    }

    // Pad with zeros to make it 5 digits
    const paddedNumber = nextNumber.toString().padStart(7, '0')
    const code = `ORD${paddedNumber}`

    return NextResponse.json({ success: true, code })
  } catch (error) {
    console.error('Error generating order code:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
