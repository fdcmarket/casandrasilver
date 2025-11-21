import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'
import * as XLSX from 'xlsx'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const userId = formData.get('userId') as string // ID user yang melakukan import

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'File tidak ditemukan' },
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
    
    // Konversi ke JSON dengan opsi raw: false untuk mendapatkan nilai asli
    const data = XLSX.utils.sheet_to_json(worksheet, { 
      header: 1,
      raw: false,
      defval: ''
    })

    if (data.length < 2) {
      return NextResponse.json(
        { success: false, error: 'File Excel kosong' },
        { status: 400 }
      )
    }

    // Ambil header dan validasi
    const headers = data[0] as string[]
    const expectedHeaders = ['Barcode', 'No Faktur', 'Kode Barang', 'Harga Jual', 'Ongkos', 'banyak', 'Cek', 'Terjual', 'ket', 'model']
    
    const isValidHeaders = expectedHeaders.every(header => 
      headers.includes(header)
    )

    if (!isValidHeaders) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Format kolom tidak sesuai. Kolom yang diperlukan: Barcode, No Faktur, Kode Barang, Harga Jual, Ongkos, banyak, Cek, Terjual, ket, model' 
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

    // Kumpulkan semua data unik dari Excel untuk query yang efisien
    const uniqueNoFaktur = new Set<string>()
    const uniqueKodeBarang = new Set<string>()
    const uniqueBarcodes = new Set<string>()

    // First pass: collect unique data from Excel
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      if (!row || row.length === 0 || row.every(cell => cell === null || cell === undefined || cell === '')) {
        continue
      }

      const [
        barcode,
        noFaktur,
        kodeBarang,
        hargaJual,
        ongkos,
        banyak,
        cek,
        terjual,
        ket,
        model
      ] = row

      if (noFaktur) uniqueNoFaktur.add(noFaktur.toString().trim())
      if (kodeBarang) uniqueKodeBarang.add(kodeBarang.toString().trim())
      if (barcode) uniqueBarcodes.add(barcode.toString().trim())
    }

    // Generate stockInbound codes dari No Faktur
    const stockInboundCodes = Array.from(uniqueNoFaktur).map(noFaktur => 
      `TPJ${noFaktur.padStart(6, '0')}`
    )

    // Query data yang diperlukan
    const [stockInbounds, stockItems, existingItems, existingDetails] = await Promise.all([
      // Query StockInbound berdasarkan kode yang digenerate
      prisma.stockInbound.findMany({
        where: {
          code: {
            in: stockInboundCodes
          }
        },
        select: { id: true, code: true }
      }),
      // Query StockItem berdasarkan kode barang
      prisma.stockItem.findMany({
        where: {
          code: {
            in: Array.from(uniqueKodeBarang)
          }
        },
        select: { id: true, code: true, item_type_id: true, kadar_id: true }
      }),
      // Query existing Items berdasarkan barcode
      prisma.item.findMany({
        where: {
          barcode: {
            in: Array.from(uniqueBarcodes)
          }
        },
        select: { id: true, barcode: true }
      }),
      // Query existing StockInboundDetail berdasarkan barcode
      prisma.stockInboundDetail.findMany({
        where: {
          barcode: {
            in: Array.from(uniqueBarcodes)
          }
        },
        select: { id: true, barcode: true }
      })
    ])

    // Buat mapping untuk cepat mencari data
    const stockInboundMap = new Map(stockInbounds.map(inbound => [inbound.code, inbound]))
    const stockItemMap = new Map(stockItems.map(item => [item.code, item]))
    const existingItemMap = new Map(existingItems.map(item => [item.barcode, item]))
    const existingDetailMap = new Map(existingDetails.map(detail => [detail.barcode, detail]))

    // Helper function untuk parse currency "Rp40,000" menjadi number - FIXED VERSION
    const parseCurrency = (currencyString: string): number => {
      if (!currencyString || currencyString.trim() === '') return 0
      
      let cleanString = currencyString.toString().trim()
      
      console.log('Currency parsing - Original:', cleanString)
      
      // Hapus prefix "Rp" jika ada
      cleanString = cleanString.replace(/^Rp\s*/i, '')
      
      // Handle format Indonesia: 40,000 (40 ribu) 
      // Hapus SEMUA koma dan titik (separator ribuan)
      cleanString = cleanString.replace(/[,.]/g, '')
      
      console.log('Currency parsing - After removing separators:', cleanString)
      
      // Parse sebagai integer (tidak ada desimal dalam format ini)
      const result = parseInt(cleanString, 10)
      
      console.log('Currency parsing - Result:', result)
      
      return isNaN(result) ? 0 : result
    }

    // Alternatif function yang lebih robust
    const parseCurrencyRobust = (currencyString: string): number => {
      if (!currencyString || currencyString.trim() === '') return 0
      
      let cleanString = currencyString.toString().trim()
      
      console.log('Robust parsing - Original:', cleanString)
      
      // Hapus prefix "Rp" 
      cleanString = cleanString.replace(/^Rp\s*/i, '')
      
      // Handle berbagai format:
      // 40,000 → 40000
      // 40.000 → 40000  
      // 40,000.50 → 40000.50 (jika ada desimal)
      // 40.000,50 → 40000.50 (jika ada desimal)
      
      // Cek jika ada desimal (baik . atau , sebagai separator desimal)
      const hasDecimal = /[.,]\d{1,2}$/.test(cleanString)
      
      if (hasDecimal) {
        // Format dengan desimal
        // Pisahkan bagian integer dan desimal
        let integerPart = cleanString
        let decimalPart = '00'
        
        // Jika koma sebagai separator desimal (format Eropa: 40.000,50)
        if (cleanString.includes(',') && cleanString.lastIndexOf('.') < cleanString.lastIndexOf(',')) {
          const parts = cleanString.split(',')
          integerPart = parts[0]
          decimalPart = parts[1] || '00'
          // Hapus titik dari integer part (separator ribuan)
          integerPart = integerPart.replace(/\./g, '')
        } 
        // Jika titik sebagai separator desimal (format US: 40,000.50)
        else if (cleanString.includes('.') && cleanString.lastIndexOf('.') > cleanString.lastIndexOf(',')) {
          const parts = cleanString.split('.')
          integerPart = parts.slice(0, -1).join('') // Gabungkan semua bagian kecuali yang terakhir
          decimalPart = parts[parts.length - 1] || '00'
          // Hapus koma dari integer part (separator ribuan)
          integerPart = integerPart.replace(/,/g, '')
        }
        
        const numericString = `${integerPart}.${decimalPart}`
        console.log('Robust parsing - With decimal:', numericString)
        const result = parseFloat(numericString)
        console.log('Robust parsing - Decimal result:', result)
        return isNaN(result) ? 0 : result
      } else {
        // Format tanpa desimal - hapus semua separator
        cleanString = cleanString.replace(/[,.]/g, '')
        console.log('Robust parsing - Without decimal:', cleanString)
        const result = parseInt(cleanString, 10)
        console.log('Robust parsing - Integer result:', result)
        return isNaN(result) ? 0 : result
      }
    }

    // Helper function untuk parse boolean dari Excel
    const parseBoolean = (value: any): boolean => {
      if (typeof value === 'boolean') return value
      if (typeof value === 'string') {
        return value.toLowerCase() === 'true' || value === '1' || value.toLowerCase() === 'yes'
      }
      return Boolean(value)
    }

    // Process each row
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      // Skip row kosong
      if (!row || row.length === 0 || row.every(cell => cell === null || cell === undefined || cell === '')) {
        continue
      }

      try {
        const [
          barcode,
          noFaktur,
          kodeBarang,
          hargaJual,
          ongkos,
          banyak,
          cek,
          terjual,
          ket,
          model
        ] = row

        console.log('Processing row:', { barcode, noFaktur, kodeBarang, hargaJual, ongkos, banyak, cek, terjual, ket, model })

        // Validasi data required
        if (!barcode) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Barcode wajib diisi`)
          continue
        }

        if (!noFaktur) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: No Faktur wajib diisi`)
          continue
        }

        if (!kodeBarang) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Kode Barang wajib diisi`)
          continue
        }

        // Clean data
        const cleanBarcode = barcode?.toString()?.trim() || ''
        const cleanNoFaktur = noFaktur?.toString()?.trim() || ''
        const cleanKodeBarang = kodeBarang?.toString()?.trim() || ''
        const cleanHargaJual = hargaJual?.toString()?.trim() || '0'
        const cleanOngkos = ongkos?.toString()?.trim() || '0'
        const cleanBanyak = parseInt(banyak?.toString() || '0')
        const cleanCek = parseBoolean(cek)
        const cleanTerjual = parseBoolean(terjual)
        const cleanKet = ket?.toString()?.trim() || ''
        const cleanModel = model?.toString()?.trim() || ''

        // Parse numeric values - GUNAKAN FUNGSI YANG BARU
        const parsedHargaJual = parseCurrency(cleanHargaJual)
        const parsedOngkos = parseCurrency(cleanOngkos)

        console.log('Final parsed values - Harga Jual:', parsedHargaJual, 'Ongkos:', parsedOngkos)

        // Validasi numeric
        if (isNaN(cleanBanyak) || cleanBanyak < 0) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Banyak harus angka positif`)
          continue
        }

        // Validasi harga dan ongkos
        if (parsedHargaJual < 0) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Harga Jual tidak valid`)
          continue
        }

        if (parsedOngkos < 0) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Ongkos tidak valid`)
          continue
        }

        // Generate stockInbound code dari No Faktur
        const stockInboundCode = `TPJ${cleanNoFaktur.padStart(6, '0')}`
        
        // Cari stockInbound berdasarkan kode
        const stockInbound = stockInboundMap.get(stockInboundCode)
        if (!stockInbound) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Stock Inbound dengan kode "${stockInboundCode}" tidak ditemukan`)
          continue
        }

        // Cari stockItem berdasarkan kode barang
        const stockItem = stockItemMap.get(cleanKodeBarang)
        if (!stockItem) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Stock Item dengan kode "${cleanKodeBarang}" tidak ditemukan`)
          continue
        }

        // Cek duplikat barcode di StockInboundDetail
        const existingDetail = existingDetailMap.get(cleanBarcode)
        if (existingDetail) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Barcode "${cleanBarcode}" sudah digunakan di Stock Inbound Detail`)
          continue
        }

        // Buat atau update Item berdasarkan barcode
        let targetItem
        const existingItem = existingItemMap.get(cleanBarcode)

        if (existingItem) {
          // Update existing item
          targetItem = await prisma.item.update({
            where: { id: existingItem.id },
            data: {
              restockCount: { increment: 1 },
              isNew: 0,
              quantity: { increment: cleanBanyak },
              updated_at: new Date(),
              fee: parsedOngkos,
              price: parsedHargaJual,
              note: cleanKet || undefined,
              model: cleanModel || undefined,
              status: cleanTerjual ? 'terjual' : 'stok'
            }
          })
        } else {
          // Create new item
          targetItem = await prisma.item.create({
            data: {
              stockItemId: stockItem.id,
              note: cleanKet || null,
              model: cleanModel || null,
              barcode: cleanBarcode,
              status: cleanTerjual ? 'terjual' : 'stok',
              weight: 0, // Default weight, bisa diupdate nanti
              quantity: cleanBanyak,
              restockCount: 0,
              isNew: 1,
              fee: parsedOngkos,
              price: parsedHargaJual,
            }
          })
        }

        // Buat StockInboundDetail
        const stockInboundDetail = await prisma.stockInboundDetail.create({
          data: {
            stockInboundId: stockInbound.id,
            stockItemId: stockItem.id,
            note: cleanKet || null,
            model: cleanModel || null,
            barcode: cleanBarcode,
            status: cleanTerjual ? 'terjual' : 'stok',
            weight: 0, // Default weight
            quantity: cleanBanyak,
            price: parsedHargaJual,
            fee: parsedOngkos,
          }
        })

        // Buat ItemInboundLink
        await prisma.itemInboundLink.create({
          data: {
            itemId: targetItem.id,
            stockDetailId: stockInboundDetail.id,
            quantityChange: cleanBanyak,
            isNew: targetItem.isNew === 1
          }
        })

        // Update TempBarcode jika ada
        try {
          await prisma.tempBarcode.updateMany({
            where: { barcode: cleanBarcode },
            data: { 
              isUsedStock: true, 
              isUsedCart: true 
            }
          })
        } catch (error) {
          // Skip error jika temp barcode tidak ditemukan
          console.log(`Temp barcode ${cleanBarcode} tidak ditemukan, skip update`)
        }

        results.success++
        results.details.push({
          row: i + 2,
          action: existingItem ? 'updated' : 'created',
          barcode: cleanBarcode,
          noFaktur: stockInboundCode,
          kodeBarang: cleanKodeBarang,
          quantity: cleanBanyak,
          hargaJual: parsedHargaJual,
          ongkos: parsedOngkos,
          status: cleanTerjual ? 'terjual' : 'stok'
        })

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
    console.error('Error importing stock inbound details:', error)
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