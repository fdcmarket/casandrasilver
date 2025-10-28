import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const purchaseId = params.id

    const purchase = await prisma.purchase.findUnique({
      where: { 
        id: purchaseId,
        deleted_at: null 
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        purchaseType: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        items: {
          where: {
            deleted_at: null
          },
          include: {
            Item: {
              include: {
                stockItem: {
                  include: {
                    item_type: {
                      select: {
                        name: true
                      }
                    },
                    kadar: {
                      select: {
                        code: true
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    })

    if (!purchase) {
      return NextResponse.json(
        { success: false, error: 'Pembelian tidak ditemukan' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: purchase
    })

  } catch (error) {
    console.error('Error fetching purchase detail:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const purchaseId = params.id
    const { date, purchaseTypeId, description, updatedByEmail } = await request.json()

    // Check if purchase exists
    const existingPurchase = await prisma.purchase.findUnique({
      where: { 
        id: purchaseId,
        deleted_at: null 
      }
    })

    if (!existingPurchase) {
      return NextResponse.json(
        { success: false, error: 'Pembelian tidak ditemukan' },
        { status: 404 }
      )
    }

    // Update purchase
    const updatedPurchase = await prisma.purchase.update({
      where: { id: purchaseId },
      data: {
        date: date ? new Date(date) : undefined,
        purchaseTypeId: purchaseTypeId || undefined,
        description: description || undefined,
        updated_at: new Date()
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        purchaseType: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        items: {
          where: {
            deleted_at: null
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Pembelian berhasil diperbarui',
      data: updatedPurchase
    })

  } catch (error) {
    console.error('Error updating purchase:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
