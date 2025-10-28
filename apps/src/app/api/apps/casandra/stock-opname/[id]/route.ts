import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

// =======================================
// ✅ GET DETAIL STOCK OPNAME BY ID
// =======================================
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params

    const data = await prisma.stockOpname.findUnique({
      where: { id: id, deleted_at: null },
      include: {
        createdBy: { select: { id: true, name: true, email: true } },
        approvedBy: { select: { id: true, name: true, email: true } },
        details: {
          include: {
            stockItem: {
              select: {
                id: true,
                code: true,
                item_type: { select: { name: true } },
                kadar: { select: { code: true } },
              },
            },
            inputBy: { select: { id: true, name: true, email: true } },
            corrections: {
              include: {
                correction: { // ✅ ambil dari relasi ke parent Correction
                  include: {
                    requestedBy: { select: { id: true, name: true, email: true } },
                    approvedBy: { select: { id: true, name: true, email: true } },
                  },
                },
              },
            },
          },
          orderBy: { created_at: 'asc' },
        },
        corrections: {
          include: {
            requestedBy: { select: { id: true, name: true, email: true } },
            approvedBy: { select: { id: true, name: true, email: true } },
            details: {
              include: {
                detail: {
                  include: {
                    stockItem: {
                      select: {
                        id: true,
                        code: true,
                        item_type: { select: { name: true } },
                        kadar: { select: { code: true } },
                      },
                    },
                    inputBy: { select: { id: true, name: true, email: true } },
                  },
                },
              },
            },
          },
        },
        histories: {
          include: {
            performedBy: { select: { id: true, name: true, email: true } },
          },
          orderBy: { created_at: 'asc' },
        },
      },
    });
    

    if (!data) {
      return NextResponse.json({ success: false, message: 'Stock opname tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error('Error fetching stock opname:', error)
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    )
  }
}
