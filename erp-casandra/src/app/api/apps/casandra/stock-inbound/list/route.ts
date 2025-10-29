// File: /src/app/api/apps/casandra/stock-inbound/list/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'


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

    // Filters
    const searchTerm = searchParams.get('search') || ''
    const filterField = searchParams.get('filterField') || ''
    const filterOperator = searchParams.get('filterOperator') || 'contains'
    const filterValue = searchParams.get('filterValue') || ''

    let whereClause: any = {}

    // Search global
    if (searchTerm) {
      whereClause.OR = [
        { code: { contains: searchTerm } },
        { description: { contains: searchTerm } },
        { createdBy: { name: { contains: searchTerm } } },
        { supplier: { name: { contains: searchTerm } } },
        { itemInputType: { name: { contains: searchTerm } } }
      ]
    }

    // Filter spesifik
    if (filterField && filterValue) {
      const buildFilterCondition = () => {
        switch (filterOperator) {
          case 'startsWith':
            return { startsWith: filterValue }
          case 'equals':
            return { equals: filterValue }
          case 'contains':
          default:
            return { contains: filterValue }
        }
      }

      const fieldMapping: Record<string, string> = {
        code: 'code',
        description: 'description',
        'createdBy.name': 'createdBy.name',
        'supplier.name': 'supplier.name',
        'itemInputType.name': 'itemInputType.name'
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

    // Hitung total data
    const totalCount = await prisma.stockInbound.count({ where: whereClause })

    // Ambil data
    const data = await prisma.stockInbound.findMany({
      where: whereClause,
      include: {
        createdBy: { select: { id: true, name: true } },
        supplier: { select: { id: true, name: true } },
        itemInputType: { select: { id: true, code: true, name: true } }
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limit
    })

    return NextResponse.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit)
      }
    })
  } catch (error) {
    console.error('Error fetching stock inbound:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
