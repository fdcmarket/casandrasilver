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
            { name: { contains: search, mode: 'insensitive' } },
            { accountNo: { contains: search, mode: 'insensitive' } },
            { accountName: { contains: search, mode: 'insensitive' } }
          ],
          deleted_at: null
        }
      : { deleted_at: null }

    // Get data with payment type relation
    const data = await prisma.masterBank.findMany({
      where,
      skip,
      take: limitNum,
      orderBy: {
        [sortBy]: sortOrder
      },
      include: {
        paymentType: {
          select: {
            id: true,
            code: true,
            name: true,
            isTransfer: true
          }
        }
      }
    })

    // Get total count
    const totalCount = await prisma.masterBank.count({ where })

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
    console.error('Error fetching banks:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { code, name, accountNo, accountName, paymentTypeId } = body

    // Validate required fields
    if (!code || !name || !accountNo || !accountName || !paymentTypeId) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Semua field harus diisi: code, name, accountNo, accountName, paymentTypeId' 
        },
        { status: 400 }
      )
    }

    // Check if code already exists
    const existingCode = await prisma.masterBank.findFirst({
      where: { code, deleted_at: null }
    })

    if (existingCode) {
      return NextResponse.json(
        { success: false, error: 'Kode bank sudah digunakan' },
        { status: 400 }
      )
    }

    // Check if account number already exists
    const existingAccountNo = await prisma.masterBank.findFirst({
      where: { accountNo, deleted_at: null }
    })

    if (existingAccountNo) {
      return NextResponse.json(
        { success: false, error: 'Nomor rekening sudah digunakan' },
        { status: 400 }
      )
    }

    // Check if payment type exists and is transfer type
    const paymentType = await prisma.masterJenisPembayaran.findFirst({
      where: { id: paymentTypeId, deleted_at: null }
    })

    if (!paymentType) {
      return NextResponse.json(
        { success: false, error: 'Jenis pembayaran tidak ditemukan' },
        { status: 400 }
      )
    }

    // Only allow banks for transfer payment types
    if (!paymentType.isTransfer) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Bank hanya bisa ditambahkan untuk jenis pembayaran transfer' 
        },
        { status: 400 }
      )
    }

    const newBank = await prisma.masterBank.create({
      data: {
        code,
        name,
        accountNo,
        accountName,
        paymentTypeId
      },
      include: {
        paymentType: {
          select: {
            id: true,
            code: true,
            name: true,
            isTransfer: true
          }
        }
      }
    })

    return NextResponse.json(
      { success: true, data: newBank },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error creating bank:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
