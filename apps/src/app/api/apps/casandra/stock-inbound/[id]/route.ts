import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'
import fs from 'fs'
import path from 'path'

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const inboundId = params.id

    if (!inboundId) {
      return NextResponse.json(
        { success: false, error: 'ID inbound wajib diisi' },
        { status: 400 }
      )
    }

    // Ambil semua detail untuk hapus file gambar kalau ada
    const details = await prisma.stockInboundDetail.findMany({
      where: { stockInboundId: inboundId }
    })

    // Hapus file gambar di public/uploads
    for (const detail of details) {
      if (detail.imageUrl) {
        const filePath = path.join(process.cwd(), 'public', detail.imageUrl)
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath)
        }
      }
    }

    // Hapus detail inbound
    await prisma.stockInboundDetail.deleteMany({
      where: { stockInboundId: inboundId }
    })

    // Hapus inbound utama
    await prisma.stockInbound.delete({
      where: { id: inboundId }
    })

    return NextResponse.json({
      success: true,
      message: 'Stok masuk berhasil dihapus'
    })
  } catch (err: any) {
    console.error('Error deleting stock inbound:', err)
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    )
  }
}
