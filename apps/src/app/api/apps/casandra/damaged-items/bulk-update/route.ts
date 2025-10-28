import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function PATCH(request: NextRequest) {
  try {
    const { ids, is_taken_by_owner } = await request.json()

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { success: false, error: 'IDs array is required' },
        { status: 400 }
      )
    }

    const result = await prisma.purchaseItem.updateMany({
      where: {
        id: { in: ids },
        status: 'barang_rusak'
      },
      data: {
        is_taken_by_owner,
        updated_at: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        updatedCount: result.count
      }
    })

  } catch (error) {
    console.error('Error bulk updating damaged items:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}
