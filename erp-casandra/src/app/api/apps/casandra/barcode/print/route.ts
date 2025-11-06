import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'
import { v4 as uuidv4 } from 'uuid'

interface RequestBody {
  itemId?: string
  stockDetailId?: string
  quantity?: number
  created_by_email?: string
}

export async function POST(request: NextRequest) {
  try {
    const body: RequestBody = await request.json()
    const { itemId, stockDetailId, quantity, created_by_email } = body

    // Validasi input
    if (!itemId && !stockDetailId) {
      return NextResponse.json(
        { success: false, error: 'itemId atau stockDetailId wajib diisi' },
        { status: 400 }
      )
    }

    if (!created_by_email) {
      return NextResponse.json(
        { success: false, error: 'created_by_email wajib diisi' },
        { status: 400 }
      )
    }

    // Cari user
    const user = await prisma.user.findUnique({ 
      where: { email: created_by_email } 
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User tidak ditemukan' },
        { status: 404 }
      )
    }

    let itemIdToUse = itemId
    let stockDetailIdToUse = stockDetailId

    // Jika hanya stockDetailId yang diberikan, cari itemId dari stock detail
    if (!itemId && stockDetailId) {
      const stockDetail = await prisma.stockInboundDetail.findUnique({
        where: { id: stockDetailId },
        select: { 
          id: true,
          stockItemId: true,
          // Cari melalui itemLinks untuk mendapatkan itemId
          itemLinks: {
            select: {
              itemId: true
            }
          }
        }
      })

      if (!stockDetail) {
        return NextResponse.json(
          { success: false, error: 'Stock detail tidak ditemukan' },
          { status: 404 }
        )
      }

      // Jika ada itemLinks, gunakan itemId dari sana
      if (stockDetail.itemLinks && stockDetail.itemLinks.length > 0) {
        itemIdToUse = stockDetail.itemLinks[0].itemId
      }
      stockDetailIdToUse = stockDetail.id
    }

    // Validasi item exists jika itemId tersedia
    if (itemIdToUse) {
      const item = await prisma.item.findUnique({
        where: { id: itemIdToUse },
      })

      if (!item) {
        return NextResponse.json(
          { success: false, error: 'Item tidak ditemukan' },
          { status: 404 }
        )
      }
    }

    // Validasi stockDetail exists jika stockDetailId tersedia
    if (stockDetailIdToUse) {
      const stockDetail = await prisma.stockInboundDetail.findUnique({
        where: { id: stockDetailIdToUse },
      })

      if (!stockDetail) {
        return NextResponse.json(
          { success: false, error: 'Stock detail tidak ditemukan' },
          { status: 404 }
        )
      }
    }

    // Validasi quantity
    const printQuantity = Math.max(1, quantity || 1)

    // Cek apakah log sudah ada
    const whereCondition: any = {}
    
    if (itemIdToUse) {
      whereCondition.itemId = itemIdToUse
    }
    
    if (stockDetailIdToUse) {
      whereCondition.stockDetailId = stockDetailIdToUse
    }

    const existingLog = await prisma.barcodePrintLog.findFirst({
      where: whereCondition,
    })

    let log

    if (existingLog) {
      // Update existing log
      log = await prisma.barcodePrintLog.update({
        where: { id: existingLog.id },
        data: {
          printCount: { increment: printQuantity },
          // Gunakan printedAt sesuai schema
          printedAt: new Date(),
        },
      })
    } else {
      // Create new log - pastikan minimal ada itemId atau stockDetailId
      if (!itemIdToUse && !stockDetailIdToUse) {
        return NextResponse.json(
          { success: false, error: 'itemId atau stockDetailId diperlukan untuk membuat log baru' },
          { status: 400 }
        )
      }

      // Cari linkId jika ada hubungan antara item dan stockDetail
      let linkId = null
      if (itemIdToUse && stockDetailIdToUse) {
        const itemLink = await prisma.itemInboundLink.findFirst({
          where: {
            itemId: itemIdToUse,
            stockDetailId: stockDetailIdToUse
          }
        })
        if (itemLink) {
          linkId = itemLink.id
        }
      }

      log = await prisma.barcodePrintLog.create({
        data: {
          id: uuidv4(),
          itemId: itemIdToUse || null,
          stockDetailId: stockDetailIdToUse || null,
          linkId: linkId,
          userId: user.id,
          printCount: printQuantity,
          printedAt: new Date(),
        },
      })
    }

    return NextResponse.json({ 
      success: true, 
      data: log 
    })
  } catch (err: unknown) {
    console.error('Error print barcode:', err)
    
    const errorMessage = err instanceof Error ? err.message : 'Terjadi kesalahan internal server'
    
    return NextResponse.json(
      { success: false, error: errorMessage }, 
      { status: 500 }
    )
  }
}