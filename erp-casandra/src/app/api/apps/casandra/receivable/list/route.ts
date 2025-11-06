import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Pagination parameters
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    // Sorting parameters
    const sortBy = searchParams.get('sortBy') || 'created_at'
    const sortOrder = searchParams.get('sortOrder') || 'desc'

    // Filter parameters
    const searchTerm = searchParams.get('search') || ''
    const filterField = searchParams.get('filterField') || ''
    const filterOperator = searchParams.get('filterOperator') || 'contains'
    const filterValue = searchParams.get('filterValue') || ''

    // Build where clause
    let whereClause: any = {
      deleted_at: null
    }

    if (searchTerm) {
      whereClause.OR = [
        { id: { contains: searchTerm } },
        { name: { contains: searchTerm } },
        { description: { contains: searchTerm } },
        { created_by: { name: { contains: searchTerm } } }
      ]
    }

    // Add specific field filtering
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
        id: 'code',
        name: 'name',
        description: 'description',
        amount: 'amount',
        status: 'status',
        'created_by.name': 'created_by.name'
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
    const totalCount = await prisma.receivable.count({ where: whereClause })

    // Get data with relations
    const receivables = await prisma.receivable.findMany({
      where: whereClause,
      include: {
        created_by: {
          select: { id: true, name: true, email: true }
        },
        payments: {
          where: { deleted_at: null },
          select: {
            id: true,
            amount_paid: true,
            payment_date: true,
            note: true
          }
        },
        MasterStatus: {
          select: { id: true, code: true, name: true }
        }
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit
    })

    // Calculate paid amount and remaining amount
    const receivablesWithCalculations = receivables.map(receivable => {
      const totalPaid = receivable.payments.reduce((sum, payment) => 
        sum + Number(payment.amount_paid), 0
      )
      const totalAmount = Number(receivable.amount)
      const remainingAmount = totalAmount - totalPaid

      return {
        ...receivable,
        totalPaid,
        remainingAmount,
        amount: totalAmount
      }
    })

    return NextResponse.json({
      success: true,
      data: receivablesWithCalculations,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching receivables:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        //details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    )
  }
}