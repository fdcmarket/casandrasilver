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
        { code: { contains: searchTerm } },
        { customer: { name: { contains: searchTerm } } },
        { customer: { phone: { contains: searchTerm } } },
        { user: { name: { contains: searchTerm } } },
        { saleItems: { some: { items: { barcode: { contains: searchTerm } } } } }
      ]
    }
    
    // Add specific field filtering
    if (filterField && filterValue) {
      const buildFilterCondition = () => {
        const condition: any = {}
        
        switch (filterOperator) {
          case 'startsWith':
            condition.startsWith = filterValue
            break
          case 'endsWith':
            condition.endsWith = filterValue
            break
          case 'equals':
            condition.equals = filterValue
            break
          case 'contains':
          default:
            condition.contains = filterValue
            break
        }
        
        return condition
      }
      
      // Map frontend field names to database field names
      const fieldMapping: { [key: string]: string } = {
        'code': 'code',
        'date': 'date',
        'customer.name': 'customer.name',
        'customer.phone': 'customer.phone',
        'user.name': 'user.name',
        'totalPrice': 'totalPrice',
        'discount': 'discount'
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
    const totalCount = await prisma.sale.count({ 
      where: whereClause 
    })
    
    // Handle sorting for nested fields
    let orderBy: any = {}
    
    // Map frontend sort field to database field
    const sortFieldMapping: { [key: string]: string } = {
      'code': 'code',
      'date': 'date',
      'customer.name': 'customer.name',
      'customer.phone': 'customer.phone',
      'user.name': 'user.name',
      'totalPrice': 'totalPrice',
      'discount': 'discount',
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
    const sales = await prisma.sale.findMany({
      where: whereClause,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
            type: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        status: {
          select: {
            id: true,
            name: true
          }
        },
        // Menggunakan saleItems dengan field yang benar
        saleItems: {
          include: {
            // Field yang benar adalah 'items' bukan 'item'
            items: {
              include: {
                stockItem: {
                  include: {
                    item_type: {
                      select: {
                        id: true,
                        code: true,
                        name: true
                      }
                    },
                    kadar: {
                      select: {
                        id: true,
                        code: true,
                        rate: true,
                        price: true
                      }
                    }
                  }
                },
                // Include type dan rate langsung dari Item
                type: {
                  select: {
                    id: true,
                    code: true,
                    name: true
                  }
                },
                rate: {
                  select: {
                    id: true,
                    code: true,
                    rate: true,
                    price: true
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
    
    // Transform data untuk response yang lebih bersih
    const transformedSales = sales.map(sale => ({
      ...sale,
      // Menghitung total quantity dari semua saleItems
      totalQuantity: sale.saleItems.reduce((sum, saleItem) => sum + saleItem.quantity, 0),
      // Menghitung total items (jumlah jenis item)
      totalItems: sale.saleItems.length,
      // Format data saleItems untuk response yang lebih mudah
      saleItems: sale.saleItems.map(saleItem => ({
        ...saleItem,
        // Menambahkan informasi item yang lebih mudah diakses
        itemInfo: {
          id: saleItem.items.id,
          barcode: saleItem.items.barcode,
          weight: saleItem.items.weight,
          quantity: saleItem.items.quantity,
          type: saleItem.items.type,
          rate: saleItem.items.rate,
          stockItem: saleItem.items.stockItem
        }
      }))
    }))
    
    return NextResponse.json({
      success: true,
      data: transformedSales,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching sales:', error)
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
