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
    
    // Build where clause for filters
    let whereClause: any = {
      deleted_at: null
    }
    
    if (searchTerm) {
      whereClause.OR = [
        { code: { contains: searchTerm, mode: 'insensitive' } },
        { description: { contains: searchTerm, mode: 'insensitive' } },
        { createdBy: { name: { contains: searchTerm, mode: 'insensitive' } } }
      ]
    }
    
    // Add specific field filtering
    if (filterField && filterValue) {
      const buildFilterCondition = () => {
        switch (filterOperator) {
          case 'startsWith':
            return { startsWith: filterValue, mode: 'insensitive' }
          case 'endsWith':
            return { endsWith: filterValue, mode: 'insensitive' }
          case 'equals':
            return { equals: filterValue, mode: 'insensitive' }
          case 'contains':
          default:
            return { contains: filterValue, mode: 'insensitive' }
        }
      }
      
      // Map frontend field names to database field names
      const fieldMapping: { [key: string]: string } = {
        'code': 'code',
        'date': 'date',
        'description': 'description',
        'createdBy.name': 'createdBy.name'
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
    
    // Get total count for pagination
    const totalCount = await prisma.stockOutbound.count({ 
      where: whereClause 
    })
    
    // Handle sorting for nested fields
    let orderBy: any = {}
    
    // Map frontend sort field to database field
    const sortFieldMapping: { [key: string]: string } = {
      'code': 'code',
      'date': 'date',
      'description': 'description',
      'createdBy.name': 'createdBy.name',
      'created_at': 'created_at'
    }
    
    const dbSortField = sortFieldMapping[sortBy] || sortBy
    
    if (dbSortField.includes('.')) {
      const [relation, field] = dbSortField.split('.')
      orderBy = {
        [relation]: {
          [field]: sortOrder
        }
      }
    } else {
      orderBy = {
        [dbSortField]: sortOrder
      }
    }
    
    // Get paginated and sorted data
    const outbounds = await prisma.stockOutbound.findMany({
      where: whereClause,
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        details: {
          include: {
            stockItem: {
              include: {
                item_type: {
                  select: {
                    code: true,
                    name: true
                  }
                },
                kadar: {
                  select: {
                    code: true,
                    rate: true
                  }
                }
              }
            }
          }
        }
      },
      orderBy: orderBy,
      skip,
      take: limit
    })

    // Calculate totals
    const outboundsWithTotals = outbounds.map(outbound => {
      const totalQuantity = outbound.details.reduce((sum, detail) => sum + detail.quantity, 0)
      const totalWeight = outbound.details.reduce((sum, detail) => sum + Number(detail.weight), 0)

      return {
        ...outbound,
        totalQuantity,
        totalWeight
      }
    })
    
    return NextResponse.json({
      success: true,
      data: outboundsWithTotals,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching stock outbounds:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
