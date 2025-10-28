import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const kadarOptions = await prisma.masterKadar.findMany({
      select: {
        id: true,
        code: true,
        rate: true,
        price: true
      },
      orderBy: {
        rate: 'desc' // Sort by rate descending (highest purity first)
      }
    })

    // Convert Decimal to number for JSON serialization
    const formattedKadar = kadarOptions.map(kadar => ({
      ...kadar,
      price: Number(kadar.price)
    }))

    return NextResponse.json(formattedKadar)
  } catch (error) {
    console.error('Error fetching kadar options:', error)

    return NextResponse.json({ error: 'Failed to fetch kadar options' }, { status: 500 })
  }
}
