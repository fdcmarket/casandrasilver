import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Pagination parameters
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    // Get customer ID from query params (in real app, this would come from auth/session)
   

    // Build where clause
    const whereClause = {
      deleted_at: null
    }

    // Total count
    const totalCount = await prisma.sale.count({ where: whereClause })

    // Get sales data with relations
    const sales = await prisma.sale.findMany({
      where: whereClause,
      include: {
        saleItems: {
          include: {
            items: {
              include: {
                stockItem: {
                  include: {
                    item_type: true,
                    kadar: true
                  }
                }
              }
            }
          }
        },
        status: true,
        paymentType: true,
        bank: true
      },
      orderBy: { created_at: 'desc' },
      skip,
      take: limit
    })

    // Format the response data
    const formattedSales = sales.map(sale => {
      const totalItems = sale.saleItems.reduce((sum, item) => sum + item.quantity, 0)
      const totalAmount = Number(sale.totalPrice)
      const paidAmount = Number(sale.paidAmount) || 0
      const changeAmount = Number(sale.changeAmount) || 0

      return {
        id: sale.id,
        code: sale.code,
        date: sale.date,
        totalItems,
        totalAmount,
        paidAmount,
        changeAmount,
        discount: Number(sale.discount),
        status: sale.status?.name || 'Unknown',
        paymentType: sale.paymentType?.name || 'Cash',
        bank: sale.bank?.name,
        paymentDate: sale.paymentDate,
        created_at: sale.created_at,
        items: sale.saleItems.map(item => ({
          id: item.id,
          itemCode: item.items.stockItem?.code,
          itemType: item.items.stockItem?.item_type?.name,
          kadar: item.items.stockItem?.kadar?.rate,
          weight: item.items.weight ? Number(item.items.weight) : null,
          quantity: item.quantity,
          price: Number(item.price),
          cutting_fee: Number(item.cutting_fee),
          subtotal: Number(item.subtotal)
        }))
      }
    })

    return NextResponse.json({
      success: true,
      data: formattedSales,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching customer history:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    )
  }
}