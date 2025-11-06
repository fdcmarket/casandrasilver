import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function POST(request: NextRequest) {
  try {
    const { itemIds, status } = await request.json()

    // Validate required fields
    if (!itemIds || !status) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing required fields: itemIds and status are required' 
        },
        { status: 400 }
      )
    }

    // Validate status value
    const validStatuses = ['barang_rusak', 'cucian']
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Invalid status value',
          validStatuses 
        },
        { status: 400 }
      )
    }

    // Validate itemIds is an array
    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'itemIds must be a non-empty array' 
        },
        { status: 400 }
      )
    }

    // Update purchase items status in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Check if all items exist
      const existingItems = await tx.purchaseItem.findMany({
        where: {
          id: { in: itemIds },
          deleted_at: null
        },
        select: {
          id: true,
          status: true
        }
      })

      // Check if all requested items were found
      const foundIds = existingItems.map(item => item.id)
      const missingIds = itemIds.filter(id => !foundIds.includes(id))

      if (missingIds.length > 0) {
        throw new Error(`Some items not found: ${missingIds.join(', ')}`)
      }

      // Update the status of all items
      const updatedItems = await tx.purchaseItem.updateMany({
        where: {
          id: { in: itemIds },
          deleted_at: null
        },
        data: {
          status: status as any, // Type assertion since we validated the status
          updated_at: new Date()
        }
      })

      // Get the updated items with their relations for response
      const itemsWithDetails = await tx.purchaseItem.findMany({
        where: {
          id: { in: itemIds },
          deleted_at: null
        },
        include: {
          purchase: {
            select: {
              id: true,
              code: true,
              date: true
            }
          },
          Item: {
            select: {
              id: true,
              barcode: true,
              model: true
            }
          }
        }
      })

      return {
        updatedCount: updatedItems.count,
        items: itemsWithDetails
      }
    })

    return NextResponse.json({
      success: true,
      message: `Successfully updated status to '${status}' for ${result.updatedCount} items`,
      data: result
    })

  } catch (error: any) {
    console.error('Error updating purchase items status:', error)

    // Handle specific errors
    if (error.message.includes('not found')) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 404 }
      )
    }

    if (error.code === 'P2025') {
      return NextResponse.json(
        { success: false, error: 'One or more items not found' },
        { status: 404 }
      )
    }

    if (error.code === 'P2003') {
      return NextResponse.json(
        { success: false, error: 'Invalid data reference' },
        { status: 400 }
      )
    }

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

