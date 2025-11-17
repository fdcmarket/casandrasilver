import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../libs/prisma'

export async function POST(request: NextRequest) {
  try {
    const { 
      code, 
      date, 
      customerId, 
      createdByEmail, 
      items,
      // Tambahan field pembayaran
      paymentTypeId,
      bankId,
      paidAmount,
      paymentDate
    } = await request.json()

    // Validate required fields
    if (!code || !date || !createdByEmail || !items || items.length === 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing required fields',
          details: {
            code: !code,
            date: !date,
            createdByEmail: !createdByEmail,
            items: !items || items.length === 0
          }
        },
        { status: 400 }
      )
    }

    // Find user by email to get the ID
    const user = await prisma.user.findUnique({
      where: { email: createdByEmail },
      select: { id: true }
    })

    if (!user) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'User not found',
          email: createdByEmail
        },
        { status: 404 }
      )
    }

    // Check if sale code already exists
    const existingSale = await prisma.sale.findFirst({
      where: { 
        code: code,
        deleted_at: null
      }
    })

    if (existingSale) {
      return NextResponse.json(
        { success: false, error: 'Kode penjualan sudah digunakan' },
        { status: 400 }
      )
    }

    if (customerId) {
      // Validate customer exists
      const customer = await prisma.customer.findUnique({
        where: { 
          id: customerId,
          deleted_at: null
        }
      })

      if (!customer) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Customer not found',
            customerId: customerId
          },
          { status: 404 }
        )
      }
    }

    // Validasi payment type jika ada
    if (paymentTypeId) {
      const paymentType = await prisma.masterJenisPembayaran.findUnique({
        where: { 
          id: paymentTypeId,
          deleted_at: null
        }
      })

      if (!paymentType) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Jenis pembayaran tidak valid'
          },
          { status: 400 }
        )
      }

      // Jika payment type adalah transfer, validasi bank
      if (paymentType.isTransfer && !bankId) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Bank harus dipilih untuk pembayaran transfer'
          },
          { status: 400 }
        )
      }

      // Validasi bank jika dipilih
      if (bankId) {
        const bank = await prisma.masterBank.findUnique({
          where: { 
            id: bankId,
            deleted_at: null
          }
        })

        if (!bank) {
          return NextResponse.json(
            { 
              success: false, 
              error: 'Bank tidak valid'
            },
            { status: 400 }
          )
        }
      }
    }

    // Validate items and check stock availability + get item details for calculation
    const itemDetails = []
    for (const item of items) {
      if (!item.stockItemId) {
        return NextResponse.json(
          { 
            success: false, 
            error: 'Item ID is required for all items'
          },
          { status: 400 }
        )
      }

      // Check if item exists and has sufficient stock
      const existingItem = await prisma.item.findUnique({
        where: { 
          id: item.stockItemId,
          deleted_at: null
        },
        select: {
          id: true,
          quantity: true,
          weight: true,
          price: true
        }
      })

      if (!existingItem) {
        return NextResponse.json(
          { 
            success: false, 
            error: `Item dengan ID ${item.stockItemId} tidak ditemukan`
          },
          { status: 404 }
        )
      }

      if (existingItem.quantity < item.quantity) {
        return NextResponse.json(
          { 
            success: false, 
            error: `Stok tidak cukup untuk item ${item.stockItemId}. Stok tersedia: ${existingItem.quantity}, jumlah diminta: ${item.quantity}`
          },
          { status: 400 }
        )
      }

      itemDetails.push({
        ...item,
        existingItem
      })
    }

    // Calculate subtotal sebelum diskon item dan total diskon item
    let subtotalBeforeDiscount = 0
    let totalItemDiscount = 0

    itemDetails.forEach((item: any) => {
      const weight = Number(item.existingItem.weight) || 0
      const pricePerGram = Number(item.price) || 0
      const cuttingFee = Number(item.cutting_fee) || 0
      const quantity = Number(item.quantity) || 0
      const discountItem = Number(item.discount) || 0

      // Hitung subtotal per item sebelum diskon: (harga per gram * berat) + ongkos
      const itemSubtotalBeforeDiscount = ((pricePerGram * weight) * quantity) + (quantity * cuttingFee)
      
      subtotalBeforeDiscount += itemSubtotalBeforeDiscount
      totalItemDiscount += discountItem
    })

    // Total harga setelah diskon item
    const totalPrice = subtotalBeforeDiscount - totalItemDiscount

    // Hitung change amount jika ada paidAmount
    const paidAmountNum = Number(paidAmount) || 0
    const changeAmount = paidAmountNum > 0 ? Math.max(0, paidAmountNum - totalPrice) : 0

    // Create sale and update items in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create sale - menggunakan saleItems untuk relasi
      const saleData: any = {
        code,
        date: new Date(date),
        discount: totalItemDiscount, // Total diskon dari semua item
        totalPrice,
        // Conditionally connect customer
        ...(customerId && {
          customer: {
            connect: { id: customerId }
          }
        }),
        user: {
          connect: { id: user.id }
        },
        // Payment fields
        ...(paymentTypeId && {
          paymentType: {
            connect: { id: paymentTypeId }
          }
        }),
        ...(bankId && {
          bank: {
            connect: { id: bankId }
          }
        }),
        ...(paidAmountNum > 0 && {
          paidAmount: paidAmountNum,
          changeAmount: changeAmount,
          paymentDate: paymentDate ? new Date(paymentDate) : new Date()
        }),
        // Menggunakan saleItems dengan discount_item
        saleItems: {
          create: items.map((item: any) => {
            const itemDetail = itemDetails.find(d => d.stockItemId === item.stockItemId)
            const weight = Number(itemDetail?.existingItem?.weight) || 0
            const pricePerGram = Number(item.price) || 0
            const cuttingFee = Number(item.cutting_fee) || 0
            const quantity = Number(item.quantity) || 0
            const discount = Number(item.discount) || 0
            
            // Hitung subtotal untuk sale item: sebelum diskon dan setelah diskon
            const subtotalBeforeDiscount = ((pricePerGram * weight) * quantity) + (quantity * cuttingFee)
            const subtotalAfterDiscount = subtotalBeforeDiscount - discount

            return {
              items: {
                connect: { id: item.stockItemId }
              },
              quantity: item.quantity,
              price: item.price,
              cutting_fee: item.cutting_fee || 0,
              discount: discount ,// Tambahkan discount_item
              subtotal: subtotalAfterDiscount // Subtotal setelah diskon per item
            }
          })
        }
      }

      const sale = await tx.sale.create({
        data: saleData,
        include: {
          saleItems: {
            include: {
              items: {
                include: {
                  stockItem: {
                    include: {
                      item_type: true,
                      kadar: true
                    }
                  },
                  type: true,
                  rate: true
                }
              }
            }
          },
          customer: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          paymentType: true,
          bank: true
        }
      })

      // Update item quantities and create stock out records
      for (const item of items) {
        // Update item quantity
        await tx.item.update({
          where: { id: item.stockItemId },
          data: {
            quantity: {
              decrement: item.quantity
            },
            status: 'barang_terjual'
          }
        })

        // Create stock out record
        await tx.stockOut.create({
          data: {
            itemId: item.stockItemId,
            quantity: item.quantity,
            date: new Date(date),
          }
        })
      }

      return sale
    })

    return NextResponse.json({
      success: true,
      message: 'Sale created successfully and stock updated',
      data: {
        ...result,
        summary: {
          subtotalBeforeDiscount,
          totalItemDiscount,
          totalPrice,
          paidAmount: paidAmountNum,
          changeAmount
        }
      }
    })

  } catch (error: any) {
    console.error('Error creating sale:', error)
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: 'Kode penjualan sudah digunakan' },
        { status: 400 }
      )
    }
    
    if (error.code === 'P2003') {
      return NextResponse.json(
        { success: false, error: 'Data referensi tidak valid' },
        { status: 400 }
      )
    }

    if (error.code === 'P2025') {
      return NextResponse.json(
        { success: false, error: 'Data tidak ditemukan' },
        { status: 404 }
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