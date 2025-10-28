import { NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

function padBarcode(num: number) {
  return String(num).padStart(7, '0')
}

export async function GET() {
  try {
    const barcode = await prisma.$transaction(async (tx) => {
      const [temp] = await tx.$queryRaw<
        { id: number; barcode: string }[]
      >`SELECT id, barcode FROM temp_barcodes WHERE is_used_stock = 0 AND is_used_cart = 0  AND deleted_at IS NULL ORDER BY id ASC LIMIT 1 FOR UPDATE`

      if (temp) {
        await tx.tempBarcode.update({
          where: { id: temp.id },
          data: { 
            isUsedStock: false,
            isUsedCart: true
           }
        })
        return temp.barcode
      }

      // Kalau semua sudah dipakai → ambil barcode terakhir
      const last = await tx.tempBarcode.findFirst({
        orderBy: { id: 'desc' }
      })

      const lastNumber = last ? parseInt(last.barcode, 10) : 0
      const newBarcode = padBarcode(lastNumber + 1)

      await tx.tempBarcode.create({
        data: {
          barcode: newBarcode,
          isUsedStock: false,
          isUsedCart: true
        }
      })

      return newBarcode
    })

    return NextResponse.json({ barcode })
  } catch (err: any) {
    console.error(err)
    return NextResponse.json(
      { error: 'Failed to generate barcode', details: err.message },
      { status: 500 }
    )
  }
}
