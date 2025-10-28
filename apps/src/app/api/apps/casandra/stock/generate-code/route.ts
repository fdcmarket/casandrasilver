import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

async function generateStockCode(kodeJenisId: string, kodeKadarId: string, berat: string): Promise<string> {
  const itemType = await prisma.masterItemType.findUnique({
    where: { id: kodeJenisId },
    select: { code: true }
  })

  const kadar = await prisma.masterKadar.findUnique({
    where: { id: kodeKadarId },
    select: { code: true }
  })

  if (!itemType || !kadar) {
    throw new Error('Jenis atau kadar tidak ditemukan')
  }

  // Prefix = kode kadar + kode jenis
  const prefix = `${kadar.code}${itemType.code}` // contoh: AAN

  // Cari stock terakhir dengan prefix tsb
  const latestStock = await prisma.stockItem.findFirst({
    where: { code: { startsWith: prefix } },
    orderBy: { code: 'desc' },
    select: { code: true }
  })

  
    const weightNumber = Math.round(parseFloat(berat) * 100)

    return `${prefix}${weightNumber.toString().padStart(7, '0')}`
}

export async function POST(request: NextRequest) {
  try {
    const { kodeJenisId, kodeKadarId, berat } = await request.json()

    if (!kodeJenisId || !kodeKadarId || !berat) {
      return NextResponse.json({ error: 'kodeJenisId dan kodeKadarId wajib diisi' }, { status: 400 })
    }

    const code = await generateStockCode(kodeJenisId, kodeKadarId, berat)

    return NextResponse.json({ success: true, code })
  } catch (error) {
    console.error('Error generating stock code:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}
