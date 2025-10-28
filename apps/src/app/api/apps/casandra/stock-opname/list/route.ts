import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

// =======================================
// ✅ GET list stock opname + total quantity & weight
// =======================================
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const page = Number(searchParams.get('page')) || 1
    const limit = Number(searchParams.get('limit')) || 10
    const sortBy = searchParams.get('sortBy') || 'created_at'
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 'asc' : 'desc'

    const [opnames, totalCount] = await Promise.all([
      prisma.stockOpname.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
          details: {
            select: {
              quantity: true,
              actual_quantity: true,
              weight: true,
              actual_weight: true
            }
          }
        }
      }),
      prisma.stockOpname.count()
    ])

    // ✅ Hitung total quantity & weight untuk setiap opname
// src/app/api/apps/casandra/stock-opname/route.ts

// ...
const data = opnames.map(opname => {
  const totalQuantity = opname.details.reduce((acc, d) => acc + (d.quantity || 0), 0)
  const totalWeight = opname.details.reduce((acc, d) => acc + (Number(d.weight) || 0), 0)
  const actualTotalQuantity = opname.details.reduce((acc, d) => acc + (d.actual_quantity || 0), 0)
  const actualTotalWeight = opname.details.reduce((acc, d) => acc + (Number(d.actual_weight) || 0), 0)

    // ✅ hitung jumlah barcode yang sudah dicek
    const checkedCount = opname.details.reduce((acc, d) => {
      const checked = Array.isArray((d as any).barcodeCheck?.items)
        ? (d as any).barcodeCheck.items.length
        : 0
      return acc + checked
    }, 0)

    return {
      id: opname.id,
      code: opname.code,
      date: opname.date,
      status: opname.status,
      createdBy: opname.createdBy,
      totalQuantity,
      totalWeight,
      actualTotalQuantity,
      actualTotalWeight,
      checkedCount,
    }
  })


    return NextResponse.json({
      success: true,
      data,
      pagination: { page, limit, totalCount }
    })
  } catch (error: any) {
    console.error('Error fetching stock opname:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
