import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

// =======================================
// ✅ GET DETAIL LIST (per user)
// =======================================
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const opnameId = params.id
    const { searchParams } = new URL(req.url)

    const userEmail = searchParams.get('userEmail')
    const showAll = searchParams.get('all') === 'true'

    let whereClause: any = {
      stockOpnameId: opnameId,
      deleted_at: null
    }

    if (userEmail && !showAll) {
      const user = await prisma.user.findUnique({ where: { email: userEmail } })
      if (!user) throw new Error('User tidak ditemukan')
      whereClause.inputById = user.id
    }

    const details = await prisma.stockOpnameDetail.findMany({
      where: whereClause,
      include: {
        stockItem: {
          select: {
            id: true,
            code: true,
            berat: true,
            item_type: { select: { code: true, name: true } },
            kadar: { select: { code: true } }
          }
        },
        inputBy: { select: { id: true, name: true, email: true } }
      },
      orderBy: { created_at: 'desc' }
    })

    return NextResponse.json({ success: true, data: details })
  } catch (error: any) {
    console.error('Error fetching opname details:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

// =======================================
// ✅ POST (tambahkan detail baru / update existing)
// =======================================
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const opnameId = params.id
    const body = await req.json()
    const { stockItemId, actualQuantity, userEmail } = body

    if (!stockItemId || !userEmail) {
      return NextResponse.json(
        { success: false, error: 'stockItemId dan userEmail wajib diisi' },
        { status: 400 }
      )
    }

    const user = await prisma.user.findUnique({
      where: { email: userEmail }
    })
    if (!user) throw new Error('User tidak ditemukan')

    // 🔍 Cari stok sistem dari tabel Item
    const systemQuantity = await prisma.item.aggregate({
      where: {
        stockItemId,
        deleted_at: null,
        quantity: { gt: 0 }
      },
      _sum: { quantity: true }
    })

    const totalSystemQty = Number(systemQuantity._sum.quantity || 0)

    // 🔍 Ambil berat dari stockItem (optional)
    const stockItem = await prisma.stockItem.findUnique({
      where: { id: stockItemId },
      select: { berat: true }
    })

    const existingDetail = await prisma.stockOpnameDetail.findFirst({
      where: { stockOpnameId: opnameId, stockItemId, deleted_at: null }
    })

    let detail
    const variance = (actualQuantity ?? 0) - totalSystemQty

    if (existingDetail) {
      // 🔄 Update data opname detail
      detail = await prisma.stockOpnameDetail.update({
        where: { id: existingDetail.id },
        data: {
          actualQuantity,
          variance,
          inputById: user.id,
          inputAt: new Date(),
          updated_at: new Date()
        }
      })

      await prisma.stockOpnameHistory.create({
        data: {
          stockOpnameId: opnameId,
          action: 'detail_updated',
          performedById: user.id,
          notes: `User ${user.name || user.email} memperbarui qty barang ${stockItemId} menjadi ${actualQuantity}`
        }
      })
    } else {
      // 🆕 Tambahkan detail baru
      detail = await prisma.stockOpnameDetail.create({
        data: {
          stockOpnameId: opnameId,
          stockItemId,
          systemQuantity: totalSystemQty,
          systemWeight: stockItem?.berat ?? 0,
          actualQuantity,
          variance,
          inputById: user.id,
          inputAt: new Date()
        }
      })

      await prisma.stockOpnameHistory.create({
        data: {
          stockOpnameId: opnameId,
          action: 'detail_added',
          performedById: user.id,
          notes: `User ${user.name || user.email} menambahkan barang baru ${stockItemId} dengan qty aktual ${actualQuantity}`
        }
      })
    }

    return NextResponse.json({ success: true, data: detail })
  } catch (error: any) {
    console.error('Error creating opname detail (Item-based):', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
