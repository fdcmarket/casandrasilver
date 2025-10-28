import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit
    const sortBy = searchParams.get('sortBy') || 'created_at'
    const sortOrder = searchParams.get('sortOrder') || 'desc'
    const searchTerm = searchParams.get('search') || ''

    const where: any = { deleted_at: null }

    if (searchTerm) {
      where.OR = [
        { code: { contains: searchTerm } },
        { item_type: { name: { contains: searchTerm } } },
        { kadar: { code: { contains: searchTerm } } }
      ]
    }

    const totalCount = await prisma.stockItem.count({ where })

    const stockItems = await prisma.stockItem.findMany({
      where,
      include: {
        item_type: true,
        kadar: true,
        StockInboundDetail: { where: { deleted_at: null }, select: { quantity: true } }
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit
    })

    const result = stockItems.map((s) => ({
      ...s,
      totalQuantity: s.StockInboundDetail.reduce((sum, d) => sum + d.quantity, 0)
    }))

    return NextResponse.json({
      success: true,
      data: result,
      pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) }
    })
  } catch (error: any) {
    console.error(error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
