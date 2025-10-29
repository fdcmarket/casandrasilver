import { prisma } from '../../../../../../libs/prisma'
import { NextRequest, NextResponse } from 'next/server'

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const body = await request.json()

    const updated = await prisma.serviceTransaction.update({
      where: { id },
      data: {
        ...body,
        date: new Date(body.date),
        updated_at: new Date()
      }
    })

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ success: false, error: 'Gagal update data' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
    try {
      const { id } = params
      await prisma.serviceTransaction.update({
        where: { id },
        data: { deleted_at: new Date() }
      })
      return NextResponse.json({ success: true })
    } catch (error) {
      console.error(error)
      return NextResponse.json({ success: false, error: 'Gagal menghapus data' }, { status: 500 })
    }
  }
  
