import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

/**
 * GET - Detail cash flow
 */
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const data = await prisma.cashFlow.findUnique({
      where: { id },
      include: {
        created_by: { select: { id: true, name: true } },
        income: true,
        expense: true
      }
    })

    if (!data)
      return NextResponse.json({ success: false, error: 'Data not found' }, { status: 404 })

    return NextResponse.json({ success: true, data })
  } catch (err) {
    console.error('Error fetching cash flow detail:', err)
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 })
  }
}

/**
 * PUT - Update cash flow
 */
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const body = await request.json()

    const updated = await prisma.cashFlow.update({
      where: { id },
      data: {
        ...body,
        updated_at: new Date()
      }
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (err) {
    console.error('Error updating cash flow:', err)
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 })
  }
}

/**
 * DELETE - Soft delete
 */
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params

    await prisma.cashFlow.update({
      where: { id },
      data: { deleted_at: new Date() }
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Error deleting cash flow:', err)
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 })
  }
}
