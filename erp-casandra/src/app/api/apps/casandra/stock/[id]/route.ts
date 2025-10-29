import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

// GET - Get single item
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const item = await prisma.stockItem.findUnique({
      where: { id: params.id },
      include: {
        item_type: { select: { id: true, code: true, name: true } },
        kadar: { select: { id: true, code: true, price: true } },
        created_by: { select: { id: true, name: true, email: true } }
      }
    })

    if (!item) {
      return NextResponse.json({ success: false, error: 'Item not found' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: item })
  } catch (error) {
    console.error('Error fetching stock item:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update item
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { kode_jenis_id, kode_kadar_id, berat,code } = await request.json()

    // Validate required fields
    if (!kode_jenis_id || !kode_kadar_id || !berat || !code) {
      return NextResponse.json({ success: false, error: 'Missing required fields' }, { status: 400 })
    }

    // Check if item exists
    const existingItem = await prisma.stockItem.findUnique({
      where: { id: params.id }
    })

    if (!existingItem) {
      return NextResponse.json({ success: false, error: 'Item not found' }, { status: 404 })
    }

    // Update item
    const updatedItem = await prisma.stockItem.update({
      where: { id: params.id },
      data: {
        code: code,
        item_type_id: kode_jenis_id,
        kadar_id: kode_kadar_id,
        berat: parseFloat(berat)
      },
      include: {
        item_type: { select: { id: true, code: true, name: true } },
        kadar: { select: { id: true, code: true, price: true } }
      }
    })

    return NextResponse.json({ success: true, data: updatedItem })
  } catch (error) {
    console.error('Error updating stock item:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Delete item
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Check if item exists
    const existingItem = await prisma.stockItem.findUnique({
      where: { id: params.id }
    })

    if (!existingItem) {
      return NextResponse.json({ success: false, error: 'Item not found' }, { status: 404 })
    }

    // Delete item
    await prisma.stockItem.delete({
      where: { id: params.id }
    })

    return NextResponse.json({ success: true, message: 'Item deleted successfully' })
  } catch (error) {
    console.error('Error deleting stock item:', error)
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}
