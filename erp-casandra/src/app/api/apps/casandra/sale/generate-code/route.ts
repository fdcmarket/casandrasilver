import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    // Find the latest sale to get the next number
    const latestSale = await prisma.sale.findFirst({
      orderBy: { code: 'desc' },
      select: { code: true }
    })

    let nextNumber = 1

    if (latestSale && latestSale.code.startsWith('TPJ')) {
      const numericPart = latestSale.code.replace('TPJ', '')
      const currentNumber = parseInt(numericPart, 10)
      
      if (!isNaN(currentNumber)) {
        nextNumber = currentNumber + 1
      }
    }

    // Pad with zeros to make it 5 digits
    const paddedNumber = nextNumber.toString().padStart(7, '0')
    const code = `TPJ${paddedNumber}`

    return NextResponse.json({ success: true, code })
  } catch (error) {
    console.error('Error generating sale code:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
