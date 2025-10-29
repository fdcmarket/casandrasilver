import { NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function POST(req: Request) {
  try {
    const { barcode } = await req.json()

    await prisma.tempBarcode.updateMany({
      where: { barcode, isUsedCart: true },
      data: { 
        isUsedStock: true,
        isUsedCart: false
       }
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json({ error: 'Failed to release barcode' }, { status: 500 })
  }
}
