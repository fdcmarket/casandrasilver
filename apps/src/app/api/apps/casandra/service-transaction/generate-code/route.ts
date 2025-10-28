import { prisma } from '../../../../../../libs/prisma'
import { NextRequest, NextResponse } from 'next/server'

export async function GET() {
    try {
      const last = await prisma.serviceTransaction.findFirst({
        orderBy: { created_at: 'desc' }
      })
  
      let nextNumber = 1
      if (last && last.code) {
        const match = last.code.match(/SV(\d+)/)
        if (match) nextNumber = parseInt(match[1]) + 1
      }
  
      const newCode = `SV${nextNumber.toString().padStart(7, '0')}`
      return NextResponse.json({ success: true, code: newCode })
    } catch (error) {
      return NextResponse.json({ success: false, error: 'Gagal generate code' }, { status: 500 })
    }
  }
  