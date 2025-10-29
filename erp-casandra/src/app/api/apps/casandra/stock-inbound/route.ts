
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/libs/prisma'
import { v4 as uuidv4 } from 'uuid'
import fs from 'fs'
import path from 'path'

// Folder upload lokal
const uploadDir = path.join(process.cwd(), 'public', 'uploads')
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true })
}

// Helper generate kode inbound
async function generateInboundCode() {
  const today = new Date()
  const yyyymmdd = today.toISOString().slice(0, 10).replace(/-/g, '')
  const count = await prisma.stockInbound.count({
    where: {
      created_at: {
        gte: new Date(`${today.toISOString().slice(0, 10)}T00:00:00Z`)
      }
    } 
  })
  return `TSM-${yyyymmdd}-${String(count + 1).padStart(4, '0')}`
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()

    const date = formData.get('tanggal')?.toString()
    const description = formData.get('keterangan')?.toString()
    const itemInputTypeId = formData.get('jenis_input')?.toString()
    const supplierId = formData.get('supplier')?.toString()
    const created_by_email = formData.get('created_by_email')?.toString()
    // Ambil user
    const user = created_by_email
      ? await prisma.user.findUnique({ where: { email: created_by_email } })
      : null
    if (!user) {
      return NextResponse.json({ success: false, error: 'User tidak ditemukan' }, { status: 400 })
    }

    // Parse keranjang
    const keranjangRaw = formData.get('keranjang')?.toString()
    const keranjang = keranjangRaw ? JSON.parse(keranjangRaw) : []

    // Generate kode inbound unik
    const code = await generateInboundCode()

    // Buat header
    const stockInbound = await prisma.stockInbound.create({
      data: {
        id: uuidv4(),
        code,
        date: date ? new Date(date) : new Date(),
        description: description || '',
        itemInputTypeId: itemInputTypeId || '',
        supplierId: supplierId || null,
        createdById: user.id
      }
    })

    // Loop detail
    for (const [i, item] of keranjang.entries()) {
      let imageUrl: string | null = null
      const fileField = formData.get(`gambar_${i}`)
      if (fileField && typeof fileField !== 'string') {
        const file = fileField as File
        const buffer = Buffer.from(await file.arrayBuffer())
        const filename = `${uuidv4()}-${file.name}`
        const filepath = path.join(uploadDir, filename)
        fs.writeFileSync(filepath, buffer)
        imageUrl = `/uploads/${filename}`
      }

      // Simpan ke stockInboundDetail
      const detail = await prisma.stockInboundDetail.create({
        data: {
          id: uuidv4(),
          stockInboundId: stockInbound.id,
          stockItemId: item.id,
          weight: item.berat ? Number(item.berat) : 0,
          quantity: item.quantity || 1,
          note: item.keterangan || null,
          model: item.model || null,
          imageUrl,
          barcode: item.barcode || null,
          status: 'stok',
          fee: item.fee ? Number(item.fee) : 0,
          price: item.price ? Number(item.price) : 0
      
        }
      })

      // Cek item berdasarkan barcode
      let targetItem
      if (item.barcode) {
        targetItem = await prisma.item.findUnique({
          where: { barcode: item.barcode }
        })

        if (targetItem) {
          targetItem = await prisma.item.update({
            where: { id: targetItem.id },
            data: {
              restockCount: { increment: 1 },
              isNew: 0,
              quantity: { increment: item.quantity || 1 },
              updated_at: new Date(),
              fee: item.fee ? Number(item.fee) : 0,
              price: item.price ? Number(item.price) : 0,
            }
          })
        } else {
          targetItem = await prisma.item.create({
            data: {
              stockItemId: item.id,
              note: item.keterangan || null,
              model: item.model || null,
              imageUrl,
              barcode: item.barcode,
              status: 'stok',
              weight: item.berat ? Number(item.berat) : 0,
              quantity: item.quantity || 1,
              restockCount: 0,
              isNew: 1,
              fee: item.fee ? Number(item.fee) : 0,
              price: item.price ? Number(item.price) : 0,
            }
          })
        }
      }

      // Simpan link pivot
      if (targetItem) {
        await prisma.itemInboundLink.create({
          data: {
            id: uuidv4(),
            itemId: targetItem.id,
            stockDetailId: detail.id,
            quantityChange: item.quantity || 1,
            isNew: targetItem.isNew === 1
          }
        })
      }

      await prisma.tempBarcode.update(
        {
          where: { barcode: item.barcode || '' },
          data: { isUsedStock: true, isUsedCart: true}
        }
      )
    }

    return NextResponse.json({ success: true, data: stockInbound })
  } catch (err: any) {
    console.error('Error saving stock inbound:', err)
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}

