import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    // Find the latest purchase to get the next number
    const latestPurchase = await prisma.purchase.findFirst({
      orderBy: { code: 'desc' },
      select: { code: true }
    })

    let nextNumber = 1

    if (latestPurchase && latestPurchase.code.startsWith('TBP')) {
      const numericPart = latestPurchase.code.replace('TBP', '')
      const currentNumber = parseInt(numericPart, 10)
      
      if (!isNaN(currentNumber)) {
        nextNumber = currentNumber + 1
      }
    }

    // Pad with zeros to make it 5 digits
    const paddedNumber = nextNumber.toString().padStart(6, '0')
    const code = `TBP${paddedNumber}`

    return NextResponse.json({ success: true, code })
  } catch (error) {
    console.error('Error generating purchase code:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
