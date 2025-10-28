import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { prisma } from '../../../../../libs/prisma'

// GET - Get all kadar data
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Pagination parameters
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    // Sorting parameters
    const sortBy = searchParams.get('sortBy') || 'code'
    const sortOrder = searchParams.get('sortOrder') || 'asc'

    // Search parameter
    const search = searchParams.get('search') || ''

    // Build where clause
    const whereClause: any = {}

    if (search) {
      whereClause.OR = [{ name: { contains: search } }, { email: { contains: search } }, { address: { contains: search } }]
    }

    // Get total count
    const totalCount = await prisma.Customer.count({ where: whereClause })

    // Get data
    const data = await prisma.Customer.findMany({
      where: whereClause,
      include: {
        type:{ select: { id: true, code: true, name: true } }
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit
    })

    return NextResponse.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching  Customer:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Create new kadar
export async function POST(request: NextRequest) {
  try {
    const { email, name, address, phone, typeId, no_member } = await request.json()

    // Validation
    if ( !name  || !phone) {
      return NextResponse.json({ success: false, error: 'Semua field harus diisi' }, { status: 400 })
    }


    // Check if code already exists
    // const existingKadar = await prisma. Customer.findUnique({
    //   where: { email }
    // })

    // if (existingKadar) {
    //   return NextResponse.json({ success: false, error: 'supplier sudah ada' }, { status: 400 })
    // }

    // Create new kadar
    const newKadar = await prisma.Customer.create({
      data: {
        name,
        email,
        phone,
        address,
        typeId,
        no_member
      }
    })

    return NextResponse.json({
      success: true,
      data: newKadar,
      message: ' Data Customer berhasil ditambahkan'
    })
  } catch (error) {
    console.error('Error creating Customer:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
