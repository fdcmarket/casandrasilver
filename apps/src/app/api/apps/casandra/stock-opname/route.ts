import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../libs/prisma'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { code, date, description, createdByEmail } = body

    // 🔍 Cari user berdasarkan email
    const user = await prisma.user.findUnique({
      where: { email: createdByEmail }
    })
    if (!user) throw new Error('User not found')

    // ⚙️ Nonaktifkan semua opname lain yang masih aktif
    await prisma.stockOpname.updateMany({
      where: { status: 'active', deleted_at: null },
      data: { status: 'inactive' }
    })

    // 🔢 Ambil total weight & quantity dari semua item aktif
    const aggregate = await prisma.item.aggregate({
      _sum: {
        weight: true,
        quantity: true
      },
      where: { 
        deleted_at: null,
        status: { in: ['stok', 'ok'] }
      }
    })

    const totalWeight = aggregate._sum.weight ?? 0
    const totalQuantity = aggregate._sum.quantity ?? 0

    // 🧾 Buat stock opname baru (langsung aktif)
    const opname = await prisma.stockOpname.create({
      data: {
        code,
        date: new Date(date),
        notes: description,
        createdById: user.id,
        status: 'active',
        totalWeight,
        totalQuantity
      }
    })

    // 🕒 Log history
    await prisma.stockOpnameHistory.create({
      data: {
        stockOpnameId: opname.id,
        action: 'created',
        performedById: user.id,
        notes: `Stok opname ${code} berhasil dibuat oleh ${user.name} (total ${totalQuantity} item, ${totalWeight}g)`
      }
    })

    return NextResponse.json({ success: true, data: opname })
  } catch (error: any) {
    console.error('Error creating stock opname:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}




// GET list stock opname
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Pagination
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    // Sorting
    const sortBy = searchParams.get('sortBy') || 'created_at'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    // Filter
    const searchTerm = searchParams.get('search') || ''
    const filterField = searchParams.get('filterField') || ''
    const filterOperator = searchParams.get('filterOperator') || 'contains'
    const filterValue = searchParams.get('filterValue') || ''

    let whereClause: any = { deleted_at: null }

    // Pencarian global
    if (searchTerm) {
      whereClause.OR = [
        { code: { contains: searchTerm } },
        { notes: { contains: searchTerm } },
        { createdBy: { name: { contains: searchTerm } } }
      ]
    }

    // Filter spesifik
    if (filterField && filterValue) {
      const buildFilterCondition = () => {
        switch (filterOperator) {
          case 'startsWith':
            return { startsWith: filterValue }
          case 'endsWith':
            return { endsWith: filterValue }
          case 'equals':
            return { equals: filterValue }
          case 'contains':
          default:
            return { contains: filterValue }
        }
      }

      const fieldMapping: { [key: string]: string } = {
        code: 'code',
        status: 'status',
        notes: 'notes',
        'createdBy.name': 'createdBy.name',
        'approvedBy.name': 'approvedBy.name'
      }

      const dbField = fieldMapping[filterField] || filterField

      if (dbField.includes('.')) {
        const [relation, field] = dbField.split('.')
        whereClause[relation] = {
          [field]: buildFilterCondition()
        }
      } else {
        whereClause[dbField] = buildFilterCondition()
      }
    }

    // Total count
    const totalCount = await prisma.stockOpname.count({ where: whereClause })

    // Ambil data
    const items = await prisma.stockOpname.findMany({
      where: whereClause,
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
        _count: { select: { details: true, corrections: true, histories: true } }
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit
    })

    return NextResponse.json({
      success: true,
      data: items,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching stock opname:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

