import { NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

export async function GET() {
  try {
    const last = await prisma.expense.findFirst({
      orderBy: { created_at: 'desc' },
      select: { code: true }
    })

    let nextNumber = 1
    if (last?.code) {
      const match = last.code.match(/PG(\d+)/)
      if (match) nextNumber = parseInt(match[1]) + 1
    }

    const code = `PG${nextNumber.toString().padStart(7, '0')}`
    return NextResponse.json({ success: true, code })
  } catch (error) {
    console.error('Error generating expense code:', error)
    return NextResponse.json({ success: false, error: 'Failed to generate code' }, { status: 500 })
  }
}
