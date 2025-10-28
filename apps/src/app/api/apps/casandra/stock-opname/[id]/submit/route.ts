import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'
// PUT submit stock opname
export async function PUT(req: NextRequest) {
    try {
      const { pathname } = new URL(req.url)
      const parts = pathname.split('/')
      const opnameId = parts[parts.length - 1]
      const action = parts[parts.length - 2] // submit/approve/reject
  
      const body = await req.json().catch(() => ({}))
      const userEmail = body.userEmail
  
      const user = userEmail
        ? await prisma.user.findUnique({ where: { email: userEmail } })
        : null
  
      let opname
  
      if (action === 'submit') {
        opname = await prisma.stockOpname.update({
          where: { id: opnameId },
          data: { status: 'submitted' }
        })
        await prisma.stockOpnameHistory.create({
          data: {
            stockOpnameId: opnameId,
            action: 'submitted',
            performedById: user?.id || '',
            notes: 'Stock opname submitted'
          }
        })
      }
  
      if (action === 'approve') {
        opname = await prisma.stockOpname.update({
          where: { id: opnameId },
          data: { status: 'approved', approvedById: user?.id, approvedAt: new Date() }
        })
        await prisma.stockOpnameHistory.create({
          data: {
            stockOpnameId: opnameId,
            action: 'approved',
            performedById: user?.id || '',
            notes: 'Stock opname approved'
          }
        })
      }
  
      if (action === 'reject') {
        opname = await prisma.stockOpname.update({
          where: { id: opnameId },
          data: { status: 'rejected' }
        })
        await prisma.stockOpnameHistory.create({
          data: {
            stockOpnameId: opnameId,
            action: 'rejected',
            performedById: user?.id || '',
            notes: 'Stock opname rejected'
          }
        })
      }
  
      return NextResponse.json({ success: true, data: opname })
    } catch (error: any) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
  }
