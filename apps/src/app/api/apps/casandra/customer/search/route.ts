import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const phone = searchParams.get('phone') || ''
    const limit = parseInt(searchParams.get('limit') || '10')

    if (!phone) {
      return NextResponse.json(
        { success: false, error: 'Phone parameter is required' },
        { status: 400 }
      )
    }

    const customers = await prisma.customer.findMany({
      where: {
        phone: {
          contains: phone
        },
        deleted_at: null
      },
      select: {
        id: true,
        name: true,
        phone: true,
        address: true,
        email: true,
        no_member: true
      },
      take: limit,
      orderBy: {
        name: 'asc'
      }
    })

    return NextResponse.json({
      success: true,
      data: customers
    })

  } catch (error) {
    console.error('Error searching customers:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
