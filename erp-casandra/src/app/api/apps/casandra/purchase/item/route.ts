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
    const status = searchParams.get('status') || '' // Filter by status
    
    // Build where clause for filters
    let whereClause: any = {
      deleted_at: null
    }
    
    // Filter by status if provided
    if (status) {
      whereClause.status = status
    }
    
    if (searchTerm) {
      whereClause.OR = [
        { purchase: { code: { contains: searchTerm, mode: 'insensitive' } } },
        { purchase: { user: { name: { contains: searchTerm, mode: 'insensitive' } } } },
        { purchase: { user: { email: { contains: searchTerm, mode: 'insensitive' } } } },
        { purchase: { purchaseType: { name: { contains: searchTerm, mode: 'insensitive' } } } },
        { purchase: { purchaseType: { code: { contains: searchTerm, mode: 'insensitive' } } } }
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
        'purchase.code': 'purchase.code',
        'purchase.date': 'purchase.date',
        'purchase.user.name': 'purchase.user.name',
        'purchase.purchaseType.name': 'purchase.purchaseType.name',
        'weight': 'weight',
        'quantity': 'quantity',
        'price': 'price',
        'status': 'status',
        'created_at': 'created_at'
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
    const totalCount = await prisma.purchaseItem.count({ 
      where: whereClause 
    })
    
    // Handle sorting for nested fields
    let orderBy: any = {}
    
    // Map frontend sort field to database field
    const sortFieldMapping: { [key: string]: string } = {
      'purchase.code': 'purchase.code',
      'purchase.date': 'purchase.date',
      'purchase.user.name': 'purchase.user.name',
      'purchase.purchaseType.name': 'purchase.purchaseType.name',
      'weight': 'weight',
      'quantity': 'quantity',
      'price': 'price',
      'status': 'status',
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
    const purchaseItems = await prisma.purchaseItem.findMany({
      where: whereClause,
      include: {
        purchase: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
                email: true
              }
            },
            purchaseType: {
              select: {
                id: true,
                code: true,
                name: true
              }
            }
          }
        }
      },
      orderBy: orderBy,
      skip,
      take: limit
    })
    
    return NextResponse.json({
      success: true,
      data: purchaseItems,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching purchase items:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
