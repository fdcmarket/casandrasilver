import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

// 🟢 LIST
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit
    const sortBy = searchParams.get('sortBy') || 'date'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    const search = searchParams.get('search') || ''

    let whereClause: any = { deleted_at: null }

    if (search) {
      whereClause.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { created_by: { name: { contains: search, mode: 'insensitive' } } },
        { created_by: { email: { contains: search, mode: 'insensitive' } } }
      ]
    }

    const totalCount = await prisma.expense.count({ where: whereClause })
    const data = await prisma.expense.findMany({
      where: whereClause,
      include: { created_by: { select: { id: true, name: true, email: true } } },
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder }
    })

    return NextResponse.json({
      success: true,
      data,
      pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) }
    })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ success: false, message: 'Internal Server Error' }, { status: 500 })
  }
}

// 🟢 CREATE
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { code, date, amount, description, image_path_url, created_email } = body

    if (!amount || !created_email) {
      return NextResponse.json({ success: false, message: 'Missing required fields' }, { status: 400 })
    }

    // Cari user dan pastikan ada
    const user = await prisma.user.findUnique({ 
      where: { email: created_email } 
    })

    if (!user) {
      return NextResponse.json({ 
        success: false, 
        message: 'User tidak ditemukan' 
      }, { status: 404 })
    }

    const expense = await prisma.expense.create({
      data: { 
        code, 
        date: new Date(date), 
        amount, 
        description, 
        image_path_url, 
        created_by_id: user.id // ← Pastikan tidak null
      }
    })

    // Buat cash flow
    await prisma.cashFlow.create({
      data: {
        code: code || `EXP-${Date.now()}`,
        type: 'expense',
        amount: expense.amount,
        description: `Pengeluaran dari transaksi ${expense.code}`,
        expense_id: expense.id,
        created_by_id: expense.created_by_id
      }
    })
    
    return NextResponse.json({ success: true, data: expense })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ success: false, message: 'Internal Server Error' }, { status: 500 })
  }
}