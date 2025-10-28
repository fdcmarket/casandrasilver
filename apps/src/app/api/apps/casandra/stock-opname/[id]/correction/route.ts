import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

// POST request correction
export async function POST_correction(req: NextRequest) {
  try {
    const body = await req.json()
    const { stockOpnameId, requestedByEmail, details, notes } = body

    const user = await prisma.user.findUnique({
      where: { email: requestedByEmail }
    })
    if (!user) throw new Error('User not found')

    const correction = await prisma.stockOpnameCorrection.create({
      data: {
        stockOpnameId,
        requestedById: user.id,
        status: 'pending',
        correctionNotes: notes,
        details: {
          create: details.map((d: any) => ({
            detailId: d.detailId,
            correctedWeight: d.correctedWeight,
            correctedQuantity: d.correctedQuantity,
            correctionNotes: d.correctionNotes
          }))
        }
      }
    })

    await prisma.stockOpnameHistory.create({
      data: {
        stockOpnameId,
        action: 'correction_requested',
        performedById: user.id,
        notes
      }
    })

    return NextResponse.json({ success: true, data: correction })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
