import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

// 🟢 LIST & SEARCH
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit
    const sortBy = searchParams.get('sortBy') || 'date'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    const search = searchParams.get('search') || ''
    const filterField = searchParams.get('filterField')
    const filterOperator = searchParams.get('filterOperator') || 'contains'
    const filterValue = searchParams.get('filterValue')

    let whereClause: any = { deleted_at: null }

    if (search) {
      whereClause.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { created_by: { name: { contains: search, mode: 'insensitive' } } },
        { created_by: { email: { contains: search, mode: 'insensitive' } } }
      ]
    }

    if (filterField && filterValue) {
      const buildFilter = () => {
        switch (filterOperator) {
          case 'equals': return { equals: filterValue }
          case 'startsWith': return { startsWith: filterValue, mode: 'insensitive' }
          case 'endsWith': return { endsWith: filterValue, mode: 'insensitive' }
          default: return { contains: filterValue, mode: 'insensitive' }
        }
      }

      const dbField = filterField.includes('.') ? filterField.split('.') : [filterField]
      if (dbField.length === 2) {
        whereClause[dbField[0]] = { [dbField[1]]: buildFilter() }
      } else {
        whereClause[filterField] = buildFilter()
      }
    }

    const totalCount = await prisma.income.count({ where: whereClause })

    const data = await prisma.income.findMany({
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

    if (!code || !amount || !created_email) {
      return NextResponse.json({ 
        success: false, 
        message: 'Kode, jumlah, dan email pembuat wajib diisi' 
      }, { status: 400 })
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

    const income = await prisma.income.create({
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
        code: code,
        type: 'income',
        amount: income.amount,
        description: `Pemasukan dari transaksi ${income.code}`,
        income_id: income.id,
        created_by_id: income.created_by_id
      }
    })
    
    return NextResponse.json({ success: true, data: income })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ success: false, message: 'Internal Server Error' }, { status: 500 })
  }
}