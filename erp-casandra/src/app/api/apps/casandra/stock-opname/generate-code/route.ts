import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    // Find the latest stock opname to get the next number
    const latestOpname = await prisma.stockOpname.findFirst({
      orderBy: { code: 'desc' },
      select: { code: true }
    })

    let nextNumber = 1

    if (latestOpname && latestOpname.code.startsWith('SO')) {
      const numericPart = latestOpname.code.replace('SO', '')
      const currentNumber = parseInt(numericPart, 10)
      
      if (!isNaN(currentNumber)) {
        nextNumber = currentNumber + 1
      }
    }

    // Pad with zeros to make it 5 digits
    const paddedNumber = nextNumber.toString().padStart(7, '0')
    const code = `SO${paddedNumber}`

    return NextResponse.json({ success: true, code })
  } catch (error) {
    console.error('Error generating stock opname code:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
