import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    const sale = await prisma.sale.findUnique({
      where: {
        id: id,
        deleted_at: null
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true
          }
        },
        customer: {
          select: {
            id: true,
            name: true,
            phone: true,
            type: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        status: {
          select: {
            id: true,
            name: true
          }
        },
        saleItems: {
          include: {
            items: { // perhatikan singular/plural: harus sesuai schema Prisma
              include: {
                stockItem: {
                  include: {
                    item_type: {
                      select: {
                        id: true,
                        code: true,
                        name: true
                      }
                    },
                    kadar: {
                      select: {
                        id: true,
                        code: true,
                        rate: true,
                        price: true
                      }
                    }
                  }
                },
                type: {
                  select: {
                    id: true,
                    code: true,
                    name: true
                  }
                },
                rate: {
                  select: {
                    id: true,
                    code: true,
                    rate: true,
                    price: true
                  }
                }
              }
            }
          }
        }
      }
    })
    

    if (!sale) {
      return NextResponse.json(
        { success: false, error: 'Data penjualan tidak ditemukan' },
        { status: 404 }
      )
    }

    // Transform data untuk response
    const transformedSale = {
      id: sale.id,
      code: sale.code,
      date: sale.date,
      totalPrice: sale.totalPrice,
      discount: sale.discount,
      created_at: sale.created_at,
      user: sale.user,
      customer: sale.customer,
      status: sale.status,
      items: sale.saleItems.map(saleItem => ({
        id: saleItem.id,
        quantity: saleItem.quantity,
        price: saleItem.price,
        cutting_fee: saleItem.cutting_fee,
        subtotal: saleItem.subtotal,
        item: {
          id: saleItem.items.id,
          barcode: saleItem.items.barcode,
          model: saleItem.items.model,
          image: saleItem.items.imageUrl || saleItem.items.stockItem?.image_path_url || null,
          stockItem: {
            code: saleItem.items.stockItem.code,
            item_type: saleItem.items.stockItem.item_type,
            kadar: saleItem.items.stockItem.kadar,
            berat: saleItem.items.stockItem.berat,
            image_path_url: saleItem.items.stockItem.image_path_url
          }
        }
      }))
    }

    return NextResponse.json({
      success: true,
      data: transformedSale
    })

  } catch (error: any) {
    console.error('Error fetching sale:', error)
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
