import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

/**
 * GET - List semua cash flow (dengan filter, search, pagination, sorting)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit
    const sortBy = searchParams.get('sortBy') || 'created_at'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    const search = searchParams.get('search') || ''
    const type = searchParams.get('type') || '' // income | expense

    const where: any = { deleted_at: null }

    if (type) where.type = type
    if (search) {
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } }
      ]
    }

    const totalCount = await prisma.cashFlow.count({ where })

    const data = await prisma.cashFlow.findMany({
      where,
      include: {
        created_by: { select: { id: true, name: true } },
        income: { select: { id: true, code: true } },
        expense: { select: { id: true, code: true } }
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
  } catch (err) {
    console.error('Error fetching cash flows:', err)
    return NextResponse.json(
      { success: false, error: 'Internal Server Error' },
      { status: 500 }
    )
  }
}

/**
 * POST - Tambah cash flow baru
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { code, date, type, amount, description, created_by_id, income_id, expense_id } = body

    if (!code || !type || !amount || !created_by_id) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      )
    }

    const newData = await prisma.cashFlow.create({
      data: {
        code,
        date: date ? new Date(date) : new Date(),
        type,
        amount,
        description,
        income_id,
        expense_id,
        created_by_id
      }
    })

    return NextResponse.json({ success: true, data: newData })
  } catch (err) {
    console.error('Error creating cash flow:', err)
    return NextResponse.json(
      { success: false, error: 'Internal Server Error' },
      { status: 500 }
    )
  }
}
