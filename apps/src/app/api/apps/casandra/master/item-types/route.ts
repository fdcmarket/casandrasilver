import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET(request: NextRequest) {
  try {
    const itemTypes = await prisma.masterItemType.findMany({
      select: {
        id: true,
        code: true,
        name: true
      },
      orderBy: {
        code: 'asc'
      }
    })

    return NextResponse.json(itemTypes)
  } catch (error) {
    console.error('Error fetching item types:', error)
    return NextResponse.json(
      { error: 'Failed to fetch item types' },
      { status: 500 }
    )
  }
}
