ximport { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../libs/prisma'

export async function POST(request: NextRequest) {
  try {
    const { 
      code, 
      date, 
      purchaseTypeId, 
      createdByEmail,
      items,
      // Tambahkan field pembayaran
      paymentTypeId,
      bankId,
      paidAmount,
      paymentDate
    } = await request.json()

    // Validate required fields
    if (!code || !date || !purchaseTypeId || !createdByEmail || !items || items.length === 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Missing required fields',
          details: {
            code: !code,
            date: !date,
            purchaseTypeId: !purchaseTypeId,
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

    // Check if purchase code already exists
    const existingPurchase = await prisma.purchase.findFirst({
      where: { 
        code: code,
        deleted_at: null
      }
    })

    if (existingPurchase) {
      return NextResponse.json(
        { success: false, error: 'Kode pembelian sudah digunakan' },
        { status: 400 }
      )
    }

    // Check if purchase type exists
    const purchaseType = await prisma.masterPurchaseType.findUnique({
      where: { id: purchaseTypeId }
    })

    if (!purchaseType) {
      return NextResponse.json(
        { success: false, error: 'Jenis pembelian tidak ditemukan' },
        { status: 400 }
      )
    }

    // Validasi pembayaran jika ada
    if (paymentTypeId) {
      const paymentType = await prisma.masterJenisPembayaran.findUnique({
        where: { id: paymentTypeId }
      })

      if (!paymentType) {
        return NextResponse.json(
          { success: false, error: 'Jenis pembayaran tidak ditemukan' },
          { status: 400 }
        )
      }

      // Jika jenis pembayaran adalah transfer, bankId harus diisi
      if (paymentType.isTransfer && !bankId) {
        return NextResponse.json(
          { success: false, error: 'Bank harus dipilih untuk pembayaran transfer' },
          { status: 400 }
        )
      }

      // Jika jenis pembayaran bukan transfer, bankId harus null
      if (!paymentType.isTransfer && bankId) {
        return NextResponse.json(
          { success: false, error: 'Bank tidak boleh dipilih untuk pembayaran non-transfer' },
          { status: 400 }
        )
      }

      // Validasi bank jika dipilih
      if (bankId) {
        const bank = await prisma.masterBank.findUnique({
          where: { id: bankId }
        })

        if (!bank) {
          return NextResponse.json(
            { success: false, error: 'Bank tidak ditemukan' },
            { status: 400 }
          )
        }
      }

      // Validasi paidAmount
      if (paidAmount !== undefined && paidAmount < 0) {
        return NextResponse.json(
          { success: false, error: 'Jumlah pembayaran tidak valid' },
          { status: 400 }
        )
      }
    }

    // Validate each item
    for (const [index, item] of items.entries()) {
      if (item.weight === undefined || item.quantity === undefined || item.price === undefined) {
        return NextResponse.json(
          { 
            success: false, 
            error: `Item ${index + 1} missing required fields`,
            details: {
              weight: item.weight === undefined,
              quantity: item.quantity === undefined,
              price: item.price === undefined
            }
          },
          { status: 400 }
        )
      }

      if (item.quantity <= 0) {
        return NextResponse.json(
          { 
            success: false, 
            error: `Item ${index + 1} quantity must be positive`
          },
          { status: 400 }
        )
      }

      if (item.weight <= 0 || item.price <= 0) {
        return NextResponse.json(
          { 
            success: false, 
            error: `Item ${index + 1} weight and price must be positive`
          },
          { status: 400 }
        )
      }
    }

    const itemsWithRelations = await Promise.all(
      items.map(async (item: any) => {
        let itemId = null
        let saleId = null
    
        if (item.faktur && item.barcode) {
          const itemExist = await prisma.item.findFirst({
            where: {
              barcode: item.barcode,
              deleted_at: null
            },
            select: { id: true }
          })
    
          const fakturExist = await prisma.sale.findFirst({
            where: {
              code: item.faktur,
              deleted_at: null
            },
            select: { id: true }
          })
    
          if (itemExist) itemId = itemExist.id
          if (fakturExist) saleId = fakturExist.id
        }
    
        return {
          weight: item.weight,
          potongan: item.potongan || 0,
          quantity: item.quantity,
          price: item.price,
          status: item.status || 'pengecekan',
          itemId,
          saleId
        }
      })
    )
    
    // Data untuk pembelian dengan field pembayaran
    const purchaseData: any = {
      code,
      date: new Date(date),
      purchaseTypeId,
      createdById: user.id,
      items: {
        create: itemsWithRelations
      }
    }

    // Tambahkan data pembayaran jika ada
    if (paymentTypeId) {
      purchaseData.paymentTypeId = paymentTypeId
      purchaseData.bankId = bankId || null
      purchaseData.paidAmount = paidAmount !== undefined ? paidAmount : null
      purchaseData.paymentDate = paymentDate ? new Date(paymentDate) : new Date()
    }

    const purchase = await prisma.purchase.create({
      data: purchaseData,
      include: {
        items: true,
        paymentType: {
          select: {
            id: true,
            code: true,
            name: true,
            isTransfer: true
          }
        },
        bank: {
          select: {
            id: true,
            code: true,
            name: true,
            accountNo: true,
            accountName: true
          }
        }
      }
    })

    // Get the complete purchase data with relations
    const purchaseWithRelations = await prisma.purchase.findUnique({
      where: { id: purchase.id },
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
        paymentType: {
          select: {
            id: true,
            code: true,
            name: true,
            isTransfer: true
          }
        },
        bank: {
          select: {
            id: true,
            code: true,
            name: true,
            accountNo: true,
            accountName: true
          }
        }
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Purchase created successfully',
      data: purchaseWithRelations || purchase
    })

  } catch (error: any) {
    console.error('Error creating purchase:', error)
    
    if (error.code === 'P2002') {
      return NextResponse.json(
        { success: false, error: 'Kode pembelian sudah digunakan' },
        { status: 400 }
      )
    }
    
    if (error.code === 'P2003') {
      return NextResponse.json(
        { success: false, error: 'Data referensi tidak valid' },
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
