import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const roles = await prisma.role.findMany({
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            users: true
          }
        }
      },
      orderBy: { name: 'asc' }
    })

    // Format data untuk dropdown
    const options = roles.map(role => ({
      id: role.id,
      name: role.name,
      userCount: role._count.users
    }))

    return NextResponse.json({
      success: true,
      data: options
    })
  } catch (error) {
    console.error('Error fetching role options:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        message: 'Gagal mengambil data roles'
      },
      { status: 500 }
    )
  }
}