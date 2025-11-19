import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

interface Params {
  params: {
    id: string
  }
}

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id } = params

    const role = await prisma.role.findUnique({
      where: { id },
      include: {
        users: {
          select: {
            id: true,
            name: true,
            email: true,
            created_at: true
          }
        },
        roleMenus: {
          include: {
            menu: true
          }
        },
        _count: {
          select: {
            users: true,
            roleMenus: true
          }
        }
      }
    })

    if (!role) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Not found',
          message: 'Role tidak ditemukan'
        },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: role
    })
  } catch (error) {
    console.error('Error fetching role:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        message: 'Gagal mengambil data role'
      },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest, { params }: Params) {
  try {
    const { id } = params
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

    // Check if role exists
    const existingRole = await prisma.role.findUnique({
      where: { id }
    })

    if (!existingRole) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Not found',
          message: 'Role tidak ditemukan'
        },
        { status: 404 }
      )
    }

    // Check if name already exists (excluding current role)
    const duplicateRole = await prisma.role.findUnique({
      where: { 
        name: name.trim(),
        NOT: { id }
      }
    })

    if (duplicateRole) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Validation error',
          message: 'Role dengan nama tersebut sudah ada'
        },
        { status: 400 }
      )
    }

    // Update role
    const updatedRole = await prisma.role.update({
      where: { id },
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
      data: updatedRole,
      message: 'Role berhasil diperbarui'
    })
  } catch (error) {
    console.error('Error updating role:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        message: 'Gagal memperbarui role'
      },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id } = params

    // Check if role exists
    const existingRole = await prisma.role.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            users: true
          }
        }
      }
    })

    if (!existingRole) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Not found',
          message: 'Role tidak ditemukan'
        },
        { status: 404 }
      )
    }

    // Check if role has users
    if (existingRole._count.users > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Constraint violation',
          message: 'Tidak dapat menghapus role yang masih memiliki user'
        },
        { status: 400 }
      )
    }

    // Delete role
    await prisma.role.delete({
      where: { id }
    })

    return NextResponse.json({
      success: true,
      message: 'Role berhasil dihapus'
    })
  } catch (error) {
    console.error('Error deleting role:', error)
    
    // Handle foreign key constraint violation
    if (error instanceof Error && error.message.includes('foreign key constraint')) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Constraint violation',
          message: 'Tidak dapat menghapus role karena masih terkait dengan data lain'
        },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error',
        message: 'Gagal menghapus role'
      },
      { status: 500 }
    )
  }
}