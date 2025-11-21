import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'
import * as XLSX from 'xlsx'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const user = await prisma.user.findUnique({
      where: { email: 'owner@erp.com' },
      select: { id: true }
    })

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User dengan email "owner@erp.com" tidak ditemukan' },
        { status: 404 }
      )
    }

    const userId = user.id // ID user yang melakukan import

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'File tidak ditemukan' },
        { status: 400 }
      )
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID diperlukan' },
        { status: 400 }
      )
    }

    // Validasi tipe file
    if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
      return NextResponse.json(
        { success: false, error: 'Format file harus Excel (.xlsx atau .xls)' },
        { status: 400 }
      )
    }

    // Baca file Excel
    const buffer = await file.arrayBuffer()
    const workbook = XLSX.read(buffer, { type: 'buffer' })
    const sheetName = workbook.SheetNames[0]
    const worksheet = workbook.Sheets[sheetName]
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 })

    if (data.length < 2) {
      return NextResponse.json(
        { success: false, error: 'File Excel kosong' },
        { status: 400 }
      )
    }

    // Ambil header dan validasi
    const headers = data[0] as string[]
    const expectedHeaders = ['Kode', 'Kode Jenis', 'Kode Kadar', 'Berat', 'Stok', 'Opname', 'cek_OP']
    
    const isValidHeaders = expectedHeaders.every(header => 
      headers.includes(header)
    )

    if (!isValidHeaders) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Format kolom tidak sesuai. Kolom yang diperlukan: Kode, Kode Jenis, Kode Kadar, Berat, Stok, Opname, cek_OP' 
        },
        { status: 400 }
      )
    }

    // Proses data
    const rows = data.slice(1) as any[][]
    const results = {
      success: 0,
      failed: 0,
      errors: [] as string[],
      details: [] as any[]
    }

    // Cek koneksi database
    try {
      await prisma.$queryRaw`SELECT 1`
    } catch (dbError) {
      console.error('Database connection error:', dbError)
      return NextResponse.json(
        { success: false, error: 'Koneksi database gagal' },
        { status: 500 }
      )
    }

    // Ambil semua master data sekaligus untuk efisiensi
    const [itemTypes, kadarTypes, existingStockItems] = await Promise.all([
      prisma.masterItemType.findMany({
        where: {},
      }),
      prisma.masterKadar.findMany({
        where: {},
      }),
      prisma.stockItem.findMany({
        select: { code: true, id: true }
      })
    ])

    // Buat mapping untuk cepat mencari ID berdasarkan code
    const itemTypeMap = new Map(itemTypes.map(item => [item.code, item]))
    const kadarMap = new Map(kadarTypes.map(kadar => [kadar.code, kadar]))
    const existingStockMap = new Map(existingStockItems.map(item => [item.code, item]))

    // Process each row
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      // Skip row kosong
      if (!row || row.length === 0 || row.every(cell => cell === null || cell === undefined || cell === '')) {
        continue
      }

      try {
        const [
          kode,
          kodeJenis,
          kodeKadar,
          berat,
          stok,
          opname,
          cekOp
        ] = row

        // Validasi data required
        if (!kode) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Kode wajib diisi`)
          continue
        }

        if (!kodeJenis) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Kode Jenis wajib diisi`)
          continue
        }

        if (!kodeKadar) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Kode Kadar wajib diisi`)
          continue
        }

        if (!berat) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Berat wajib diisi`)
          continue
        }

        // Clean data
        const cleanKode = kode?.toString()?.trim().toUpperCase() || ''
        const cleanKodeJenis = kodeJenis?.toString()?.trim().toUpperCase() || ''
        const cleanKodeKadar = kodeKadar?.toString()?.trim() || ''
        const cleanBerat = parseFloat(berat?.toString()?.replace(',', '.') || '0')
        const cleanStok = parseInt(stok?.toString() || '0')
        const cleanOpname = opname?.toString()?.trim() || ''
        const cleanCekOp = cekOp?.toString()?.trim() || ''

        // Validasi numeric
        if (isNaN(cleanBerat) || cleanBerat <= 0) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Berat harus angka positif`)
          continue
        }

        // Cari item type berdasarkan kode
        const itemType = itemTypeMap.get(cleanKodeJenis)
        if (!itemType) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Kode Jenis "${cleanKodeJenis}" tidak ditemukan`)
          continue
        }

        // Cari kadar berdasarkan kode
        const kadar = kadarMap.get(cleanKodeKadar)
        if (!kadar) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Kode Kadar "${cleanKodeKadar}" tidak ditemukan`)
          continue
        }

        // Format data untuk database
        const stockItemData = {
          code: cleanKode,
          item_type_id: itemType.id,
          kadar_id: kadar.id,
          berat: cleanBerat,
          created_by_id: userId,
          created_at: new Date(),
          updated_at: new Date(),
        }

        // Cek duplikat berdasarkan kode
        const existingStockItem = existingStockMap.get(cleanKode)

        if (existingStockItem) {
          // Update existing stock item
          await prisma.stockItem.update({
            where: { id: existingStockItem.id },
            data: stockItemData
          })
          results.success++
          results.details.push({
            row: i + 2,
            action: 'updated',
            kode: cleanKode,
            jenis: itemType.name,
            kadar: kadar.code,
            berat: cleanBerat
          })
        } else {
          // Create new stock item
          await prisma.stockItem.create({
            data: stockItemData
          })
          results.success++
          results.details.push({
            row: i + 2,
            action: 'created',
            kode: cleanKode,
            jenis: itemType.name,
            kadar: kadar.code,
            berat: cleanBerat
          })
        }

      } catch (error) {
        console.error(`Error processing row ${i + 2}:`, error)
        results.failed++
        results.errors.push(`Baris ${i + 2}: ${error instanceof Error ? error.message : 'Unknown error'}`)
      }
    }

    return NextResponse.json({
      success: true,
      message: `Import selesai. Berhasil: ${results.success}, Gagal: ${results.failed}`,
      data: results
    })

  } catch (error) {
    console.error('Error importing stock items:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Terjadi kesalahan saat mengimport data',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}