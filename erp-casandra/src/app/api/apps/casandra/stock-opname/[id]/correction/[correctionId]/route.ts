import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../../libs/prisma'

// PUT /api/apps/casandra/stock-opname/correction/[correctionId]
export async function PUT(req: NextRequest, { params }: { params: { correctionId: string } }) {
    try {
      const { correctionId } = params
      const body = await req.json()
      const { action, userEmail, approvalNotes } = body
  
      const user = await prisma.user.findUnique({ where: { email: userEmail } })
      if (!user) throw new Error('User not found')
  
      let correction
  
      if (action === 'approve') {
        correction = await prisma.stockOpnameCorrection.update({
          where: { id: correctionId },
          data: {
            status: 'approved',
            approvedById: user.id,
            approvedAt: new Date(),
            approvalNotes
          },
          include: { details: true }
        })
  
        // Terapkan koreksi ke StockOpnameDetail
        for (const d of correction.details) {
          await prisma.stockOpnameDetail.update({
            where: { id: d.detailId },
            data: {
              actualWeight: d.correctedWeight,
              actualQuantity: d.correctedQuantity
            }
          })
        }
  
        await prisma.stockOpnameHistory.create({
          data: {
            stockOpnameId: correction.stockOpnameId,
            action: 'correction_approved',
            performedById: user.id,
            notes: approvalNotes
          }
        })
      }
  
      if (action === 'reject') {
        correction = await prisma.stockOpnameCorrection.update({
          where: { id: correctionId },
          data: {
            status: 'rejected',
            approvedById: user.id,
            approvedAt: new Date(),
            approvalNotes
          }
        })
  
        await prisma.stockOpnameHistory.create({
          data: {
            stockOpnameId: correction.stockOpnameId,
            action: 'correction_rejected',
            performedById: user.id,
            notes: approvalNotes
          }
        })
      }
  
      return NextResponse.json({ success: true, data: correction })
    } catch (error: any) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
  }
  