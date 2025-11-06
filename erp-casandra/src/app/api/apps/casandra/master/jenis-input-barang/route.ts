import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'
import PricePage from '@/app/[lang]/(dashboard)/(private)/pages/pricing/page'


export async function GET(request: NextRequest) {
  try {
    const itemTypes = await prisma.masterItemInputType.findMany({
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        price: true,
        fee: true
      },
      orderBy: {
        name: 'asc'
      }
    })

    return NextResponse.json(itemTypes)
  } catch (error) {
    console.error('Error fetching Master item input types:', error)
    return NextResponse.json(
      { error: 'Failed to fetch master item input types' },
      { status: 500 }
    )
  }
}
