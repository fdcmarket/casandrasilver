import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = searchParams.get('page') || '1'
    const limit = searchParams.get('limit') || '10'
    const sortBy = searchParams.get('sortBy') || 'code'
    const sortOrder = searchParams.get('sortOrder') || 'asc'
    const search = searchParams.get('search') || ''

    const pageNum = parseInt(page)
    const limitNum = parseInt(limit)
    const skip = (pageNum - 1) * limitNum

    // Build where clause for search
    const where = search
      ? {
          OR: [
            { code: { contains: search, mode: 'insensitive' } },
            { name: { contains: search, mode: 'insensitive' } }
          ],
          deleted_at: null
        }
      : { deleted_at: null }

    // Get data
    const data = await prisma.masterJenisPembayaran.findMany({
      where,
      skip,
      take: limitNum,
      orderBy: {
        [sortBy]: sortOrder
      }
    })

    // Get total count
    const totalCount = await prisma.masterJenisPembayaran.count({ where })

    return NextResponse.json({
      success: true,
      data,
      pagination: {
        totalCount,
        currentPage: pageNum,
        pageSize: limitNum,
        totalPages: Math.ceil(totalCount / limitNum)
      }
    })
  } catch (error) {
    console.error('Error fetching payment types:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { code, name, isTransfer = false } = body

    // Check if code already exists
    const existingCode = await prisma.masterJenisPembayaran.findFirst({
      where: { code, deleted_at: null }
    })

    if (existingCode) {
      return NextResponse.json(
        { success: false, error: 'Kode sudah digunakan' },
        { status: 400 }
      )
    }

    const newPaymentType = await prisma.masterJenisPembayaran.create({
      data: {
        code,
        name,
        isTransfer
      }
    })

    return NextResponse.json(
      { success: true, data: newPaymentType },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error creating payment type:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
