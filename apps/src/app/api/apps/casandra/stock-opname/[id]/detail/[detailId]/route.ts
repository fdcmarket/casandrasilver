import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../../libs/prisma'
// PUT /api/apps/casandra/stock-opname/[id]/detail/[detailId]
export async function PUT_detail(req: NextRequest, { params }: { params: { id: string, detailId: string } }) {
    try {
      const { id, detailId } = params
      const body = await req.json()
      const { actualQuantity, actualWeight, userEmail, notes } = body
  
      const user = await prisma.user.findUnique({ where: { email: userEmail } })
      if (!user) throw new Error('User not found')
  
      const detail = await prisma.stockOpnameDetail.update({
        where: { id: detailId },
        data: {
          actualQuantity,
          actualWeight,
          variance: (actualWeight ?? 0) - (body.systemWeight ?? 0),
          notes,
          inputById: user.id,
          inputAt: new Date()
        }
      })
  
      await prisma.stockOpnameHistory.create({
        data: {
          stockOpnameId: id,
          action: 'detail_updated',
          performedById: user.id,
          notes: `Detail ${detailId} updated`
        }
      })
  
      return NextResponse.json({ success: true, data: detail })
    } catch (error: any) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
  }
  