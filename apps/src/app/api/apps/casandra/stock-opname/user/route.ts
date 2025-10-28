import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

// GET /api/apps/casandra/stock-opname/user?status=active
export async function GET(req: NextRequest) {
    try {
      const { searchParams } = new URL(req.url)
      const userEmail = searchParams.get('userEmail')
      const status = searchParams.get('status')
  
      if (!userEmail) {
        return NextResponse.json({ success: false, error: 'User email required' }, { status: 400 })
      }
  
      const user = await prisma.user.findUnique({
        where: { email: userEmail }
      })
      if (!user) throw new Error('User not found')
  
      let whereClause: any = { deleted_at: null }
  
      // Filter by status jika ada
      if (status) {
        whereClause.status = status
      }
  
      // Untuk user biasa, hanya tampilkan yang memiliki detail yang mereka input
      if (user.roleId !== 'admin') { // Adjust role check sesuai kebutuhan
        whereClause.details = {
          some: {
            inputById: user.id
          }
        }
      }
  
      const opnames = await prisma.stockOpname.findMany({
        where: whereClause,
        include: {
          createdBy: { select: { id: true, name: true, email: true } },
          approvedBy: { select: { id: true, name: true, email: true } },
          details: {
            where: user.roleId !== 'admin' ? { inputById: user.id } : {},
            include: {
              stockItem: { include: { item_type: true, kadar: true } },
              inputBy: { select: { id: true, name: true, email: true } }
            }
          },
          _count: {
            select: {
              details: true,
              corrections: true,
              histories: true
            }
          }
        },
        orderBy: { created_at: 'desc' }
      })
  
      return NextResponse.json({ success: true, data: opnames })
    } catch (error: any) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 })
    }
  }
