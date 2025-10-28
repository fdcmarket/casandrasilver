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
        { user: { name: { contains: searchTerm, mode: 'insensitive' } } },
        { user: { email: { contains: searchTerm, mode: 'insensitive' } } },
        { purchaseType: { name: { contains: searchTerm, mode: 'insensitive' } } },
        { purchaseType: { code: { contains: searchTerm, mode: 'insensitive' } } }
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
        'purchaseType.code': 'purchaseType.code',
        'purchaseType.name': 'purchaseType.name',
        'user.name': 'user.name',
        'user.email': 'user.email',
        'date': 'date',
        'totalItems': 'totalItems',
        'totalWeight': 'totalWeight',
        'totalPrice': 'totalPrice'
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
    const totalCount = await prisma.purchase.count({ 
      where: whereClause 
    })
    
    // Handle sorting for nested fields
    let orderBy: any = {}
    
    // Map frontend sort field to database field
    const sortFieldMapping: { [key: string]: string } = {
      'code': 'code',
      'date': 'date',
      'created_at': 'created_at',
      'user.name': 'user.name',
      'user.email': 'user.email',
      'purchaseType.name': 'purchaseType.name',
      'purchaseType.code': 'purchaseType.code',
      'totalItems': 'totalItems',
      'totalWeight': 'totalWeight',
      'totalPrice': 'totalPrice'
    }
    
    const dbSortField = sortFieldMapping[sortBy] || sortBy
    
    if (dbSortField.includes('.')) {
      // Handle nested sorting (e.g., user.name, purchaseType.name)
      const [relation, field] = dbSortField.split('.')
      orderBy = {
        [relation]: {
          [field]: sortOrder
        }
      }
    } else {
      // Handle regular field sorting
      orderBy = {
        [dbSortField]: sortOrder
      }
    }
    
    // Get paginated and sorted data
    const purchases = await prisma.purchase.findMany({
      where: whereClause,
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
        },
        items: {
          select: {
            quantity: true,
            weight: true,
            price: true,
            potongan: true,
            status: true
          }
        }
      },
      orderBy: orderBy, // Use the dynamic orderBy
      skip,
      take: limit
    })

    // Calculate aggregated values
    const purchasesWithAggregates = purchases.map(purchase => {
      const totalItems = purchase.items.reduce((sum, item) => sum + (item.quantity || 0), 0)
      const totalWeight = purchase.items.reduce((sum, item) => sum + (Number(item.weight || 0) * (item.quantity || 0)), 0)
      const totalPrice = purchase.items.reduce((sum, item) => {
        const itemTotal = (Number(item.price || 0) * (item.quantity || 0)) - Number(item.potongan || 0)
        return sum + itemTotal
      }, 0)

      return {
        id: purchase.id,
        code: purchase.code,
        date: purchase.date,
        created_at: purchase.created_at,
        updated_at: purchase.updated_at,
        user: purchase.user,
        purchaseType: purchase.purchaseType,
        totalItems,
        totalWeight,
        totalPrice,
        itemsCount: purchase.items.length
      }
    })
    
    return NextResponse.json({
      success: true,
      data: purchasesWithAggregates,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching purchases:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
