import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    // Find the latest outbound to get the next number
    const latestOutbound = await prisma.stockOutbound.findFirst({
      orderBy: { code: 'desc' },
      select: { code: true }
    })

    let nextNumber = 1

    if (latestOutbound && latestOutbound.code.startsWith('SK')) {
      const numericPart = latestOutbound.code.replace('SK', '')
      const currentNumber = parseInt(numericPart, 10)
      
      if (!isNaN(currentNumber)) {
        nextNumber = currentNumber + 1
      }
    }

    // Pad with zeros to make it 5 digits
    const paddedNumber = nextNumber.toString().padStart(7, '0')
    const code = `SK${paddedNumber}`

    return NextResponse.json({ success: true, code })
  } catch (error) {
    console.error('Error generating stock outbound code:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
