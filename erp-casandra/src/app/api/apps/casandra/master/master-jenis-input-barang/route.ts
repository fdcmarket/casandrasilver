import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { prisma } from '../../../../../../libs/prisma'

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
      whereClause.OR = [{ code: { contains: search } }, { name: { contains: search } }, { description: { contains: search } }]
    }

    // Get total count
    const totalCount = await prisma.masterItemInputType.count({ where: whereClause })

    // Get data
    const data = await prisma.masterItemInputType.findMany({
      where: whereClause,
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
    console.error('Error fetching master Jenis Input Barang:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Create new kadar
export async function POST(request: NextRequest) {
  try {
    const { code, name , description,fee, price} = await request.json()

    // Validation
    if (!code || !name) {
      return NextResponse.json({ success: false, error: 'Semua field harus diisi' }, { status: 400 })
    }

    // // Check if code already exists
    // const existingKadar = await prisma.masterItemInputType.findUnique({
    //   where: { code }
    // })

    // if (existingKadar) {
    //   return NextResponse.json({ success: false, error: 'Kode Jenis input Barang sudah ada' }, { status: 400 })
    // }

    // Create new kadar
    const newJenisBarang = await prisma.masterItemInputType.create({
      data: {
        code,
        name,
        description,
        fee,
        price
      }
    })

    return NextResponse.json({
      success: true,
      data: newJenisBarang,
      message: 'Data Jenis Barang berhasil ditambahkan'
    })
  } catch (error) {
    console.error('Error creating master Jenis barang:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
