import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '100')
    const search = searchParams.get('search') || ''
    const includeUsers = searchParams.get('includeUsers') === 'true'

    const skip = (page - 1) * limit

    // Build where condition for search
    const where = search ? {
      OR: [
        { name: { contains: search, mode: 'insensitive' } }
      ]
    } : {}

    // Get roles with pagination
    const [roles, totalCount] = await Promise.all([
      prisma.role.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: 'asc' },
        include: {
          users: includeUsers ? {
            select: {
              id: true,
              name: true,
              email: true
            }
          } : false,
          _count: {
            select: {
              users: true,
              roleMenus: true
            }
          }
        }
      }),
      prisma.role.count({ where })
    ])

    const totalPages = Math.ceil(totalCount / limit)

    return NextResponse.json({
      success: true,
      data: roles,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1
      }
    })
  } catch (error) {
    console.error('Error fetching roles:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        message: 'Gagal mengambil data roles'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name } = body

    // Validation
    if (!name || name.trim() === '') {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Validation error',
          message: 'Nama role wajib diisi'
        },
        { status: 400 }
      )
    }

    // Check if role already exists
    const existingRole = await prisma.role.findUnique({
      where: { name: name.trim() }
    })

    if (existingRole) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Validation error',
          message: 'Role dengan nama tersebut sudah ada'
        },
        { status: 400 }
      )
    }

    // Create new role
    const role = await prisma.role.create({
      data: {
        name: name.trim()
      },
      include: {
        _count: {
          select: {
            users: true,
            roleMenus: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      data: role,
      message: 'Role berhasil dibuat'
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating role:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        message: 'Gagal membuat role'
      },
      { status: 500 }
    )
  }
}