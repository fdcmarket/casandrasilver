import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

// 🟡 UPDATE
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const { code, date, amount, description, image_path_url } = body

    const updated = await prisma.expense.update({
      where: { id: params.id },
      data: { code, date: new Date(date), amount, description, image_path_url, updated_at: new Date() }
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ success: false, message: 'Internal Server Error' }, { status: 500 })
  }
}

// 🔴 DELETE (Soft Delete)
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    await prisma.expense.update({
      where: { id: params.id },
      data: { deleted_at: new Date() }
    })

    return NextResponse.json({ success: true, message: 'Expense deleted successfully' })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ success: false, message: 'Internal Server Error' }, { status: 500 })
  }
}
