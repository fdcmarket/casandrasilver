import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    // Pagination parameters
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '10')
    const skip = (page - 1) * limit

    // Filter parameters
    const searchTerm = searchParams.get('search') || ''
    const filterField = searchParams.get('filterField') || ''
    const filterOperator = searchParams.get('filterOperator') || 'contains'
    const filterValue = searchParams.get('filterValue') || ''
    const isTaken = searchParams.get('isTaken')

    // Build where clause
    let whereClause: any = {
      status: 'barang_rusak',
      deleted_at: null
    }

    // Filter by taken status
    if (isTaken) {
      whereClause.is_taken_by_owner = isTaken === 'true'
    }

    // Add search term
    if (searchTerm) {
      whereClause.OR = [
        { purchase: { code: { contains: searchTerm } } },
        { Item: { barcode: { contains: searchTerm } } },
        { Item: { model: { contains: searchTerm } } }
      ]
    }

    // Add specific field filtering
    if (filterField && filterValue) {
      const buildFilterCondition = () => {
        switch (filterOperator) {
          case 'equals':
            return { equals: filterValue }
          case 'contains':
          default:
            return { contains: filterValue }
        }
      }

      const fieldMapping: { [key: string]: string } = {
        'purchase.code': 'purchase.code',
        'Item.barcode': 'Item.barcode',
        'Item.model': 'Item.model',
        'weight': 'weight',
        'quantity': 'quantity'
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
    const totalCount = await prisma.purchaseItem.count({ where: whereClause })

    // Get data
    const damagedItems = await prisma.purchaseItem.findMany({
      where: whereClause,
      include: {
        purchase: {
          select: {
            id: true,
            code: true,
            date: true
          }
        },
        Item: {
          select: {
            id: true,
            barcode: true,
            note: true,
            model: true
          }
        }
      },
      orderBy: { created_at: 'desc' },
      skip,
      take: limit
    })

    return NextResponse.json({
      success: true,
      data: damagedItems,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })

  } catch (error) {
    console.error('Error fetching damaged items:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}

// PATCH endpoint untuk update status
export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const { is_taken_by_owner } = await request.json()

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'ID is required' },
        { status: 400 }
      )
    }

    const updatedItem = await prisma.purchaseItem.update({
      where: { id },
      data: {
        is_taken_by_owner,
        updated_at: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedItem
    })

  } catch (error) {
    console.error('Error updating damaged item:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
