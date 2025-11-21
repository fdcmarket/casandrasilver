import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'
import * as XLSX from 'xlsx'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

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
    const expectedHeaders = ['No Faktur', 'Tanggal', 'ID Operator', 'id_konsumen', 'Keterangan']
    
    const isValidHeaders = expectedHeaders.every(header => 
      headers.includes(header)
    )

    if (!isValidHeaders) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Format kolom tidak sesuai. Kolom yang diperlukan: No Faktur, Tanggal, ID Operator, id_konsumen, Keterangan' 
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
    const uniqueUserNos = new Set<string>()
    const uniqueKeterangan = new Set<string>()
    const uniqueSuppliers = new Set<string>()
    const uniqueNoFaktur = new Set<string>()

    // First pass: collect unique data from Excel
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      if (!row || row.length === 0 || row.every(cell => cell === null || cell === undefined || cell === '')) {
        continue
      }

      const [
        noFaktur,
        tanggal,
        idOperator,
        idKonsumen,
        keterangan
      ] = row

      if (noFaktur) uniqueNoFaktur.add(noFaktur.toString().trim())
      if (idOperator) uniqueUserNos.add(idOperator.toString().trim())
      if (keterangan) uniqueKeterangan.add(keterangan.toString().trim().toLowerCase())
      if (idKonsumen) uniqueSuppliers.add(idKonsumen.toString().trim().toLowerCase())
    }

    // Query data yang diperlukan berdasarkan data unik dari Excel
    const [itemInputTypes, users, suppliers, existingStockInbounds] = await Promise.all([
      prisma.masterItemInputType.findMany({
        where: {
          name: {
            in: Array.from(uniqueKeterangan)
          }
        }
      }),
      prisma.user.findMany({
        where: {
          user_no: {
            in: Array.from(uniqueUserNos)
          }
        },
        select: { id: true, user_no: true, name: true }
      }),
      prisma.masterSupplier.findMany({
        where: {
          name: {
            in: Array.from(uniqueSuppliers)
          }
        },
        select: { id: true, name: true }
      }),
      prisma.stockInbound.findMany({
        where: {
          code: {
            in: Array.from(uniqueNoFaktur)
          }
        },
        select: { code: true, id: true }
      })
    ])

    // Buat mapping untuk cepat mencari data
    const itemInputTypeMap = new Map(itemInputTypes.map(item => [item.name.toLowerCase(), item]))
    const userMap = new Map(users.map(user => [user.user_no, user]))
    const supplierMap = new Map(suppliers.map(supplier => [supplier.name.toLowerCase(), supplier]))
    const existingStockInboundMap = new Map(existingStockInbounds.map(item => [item.code, item]))

    // Fungsi untuk parse tanggal format US "10/13/23 0:00" menjadi Date
    const parseUSDate = (dateString: string): Date => {
      try {
        console.log('Parsing US date string:', dateString)
        
        // Format: "10/13/23 0:00" (MM/DD/YY HH:MM)
        // Pisahkan tanggal dan waktu
        const [datePart, timePart] = dateString.split(' ').filter(part => part.trim() !== '')
        
        if (!datePart) {
          throw new Error('Bagian tanggal tidak ditemukan')
        }

        // Parse bagian tanggal "10/13/23" (MM/DD/YY)
        const [month, day, year] = datePart.split('/').map(Number)
        
        if (!month || !day || !year) {
          throw new Error('Format tanggal tidak valid')
        }

        // Parse bagian waktu "0:00" (HH:MM)
        let hours = 0
        let minutes = 0
        
        if (timePart) {
          const [h, m] = timePart.split(':').map(Number)
          hours = h || 0
          minutes = m || 0
        }

        // Convert 2-digit year to 4-digit year
        const fullYear = year < 100 ? 2000 + year : year

        // Validasi range tanggal
        if (month < 1 || month > 12 || day < 1 || day > 31 || fullYear < 1900 || fullYear > 2100) {
          throw new Error('Tanggal di luar range yang valid')
        }

        const parsedDate = new Date(fullYear, month - 1, day, hours, minutes)
        
        // Validasi hasil parsing
        if (isNaN(parsedDate.getTime())) {
          throw new Error('Tanggal tidak valid setelah parsing')
        }

        console.log('Successfully parsed US date:', parsedDate.toISOString())
        return parsedDate

      } catch (error) {
        console.error('US Date parsing error:', error)
        throw new Error(`Format tanggal tidak valid: "${dateString}"`)
      }
    }

    // Fungsi untuk parse Excel serial number ke Date
    const parseExcelSerialDate = (serial: number): Date => {
      // Excel date epoch: January 1, 1900
      const excelEpoch = new Date(1900, 0, 1)
      // Excel incorrectly considers 1900 as a leap year, so adjust for dates after Feb 28, 1900
      const days = serial - (serial > 59 ? 1 : 0)
      return new Date(excelEpoch.getTime() + (days - 1) * 24 * 60 * 60 * 1000)
    }

    // Fungsi untuk detect dan parse berbagai format tanggal
    const parseDate = (dateString: string): Date => {
      const str = dateString.toString().trim()
      console.log('Date parsing input:', str)

      // Coba parse sebagai format US "MM/DD/YY HH:MM"
      if (str.match(/^\d{1,2}\/\d{1,2}\/\d{2,4} \d{1,2}:\d{1,2}$/)) {
        return parseUSDate(str)
      }
      // Coba parse sebagai format US "MM/DD/YY"
      else if (str.match(/^\d{1,2}\/\d{1,2}\/\d{2,4}$/)) {
        return parseUSDate(str + ' 0:00') // Tambahkan waktu default
      }
      // Coba parse sebagai number (Excel serial date)
      else if (!isNaN(parseFloat(str))) {
        const excelSerial = parseFloat(str)
        const parsed = parseExcelSerialDate(excelSerial)
        console.log('Parsed as Excel serial date:', parsed.toISOString())
        return parsed
      }
      // Coba parse sebagai JavaScript Date
      else {
        const jsDate = new Date(str)
        if (isNaN(jsDate.getTime())) {
          throw new Error('Format tanggal tidak dikenali')
        }
        console.log('Parsed as JavaScript Date:', jsDate.toISOString())
        return jsDate
      }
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
          noFaktur,
          tanggal,
          idOperator,
          idKonsumen,
          keterangan
        ] = row

        console.log('Processing row:', { noFaktur, tanggal, idOperator, idKonsumen, keterangan })

        // Validasi data required
        if (!noFaktur) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: No Faktur wajib diisi`)
          continue
        }

        if (!tanggal) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Tanggal wajib diisi - baris dilewati`)
          continue
        }

        if (!idOperator) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: ID Operator wajib diisi`)
          continue
        }

        if (!keterangan) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Keterangan wajib diisi`)
          continue
        }

        // Clean data
        const cleanNoFaktur = noFaktur?.toString()?.trim() || ''
        const cleanIdOperator = idOperator?.toString()?.trim() || ''
        const cleanIdKonsumen = idKonsumen?.toString()?.trim() || ''
        const cleanKeterangan = keterangan?.toString()?.trim() || ''

        // Parse tanggal
        let parsedDate: Date
        try {
          parsedDate = parseDate(tanggal.toString())
          
          if (isNaN(parsedDate.getTime())) {
            throw new Error('Tanggal tidak valid setelah parsing')
          }

          console.log('Final parsed date:', parsedDate.toISOString())

        } catch (dateError) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Format tanggal tidak valid - "${tanggal}"`)
          continue
        }

        // Cari user berdasarkan user_no (ID Operator)
        const user = userMap.get(cleanIdOperator)
        console.log('Lookup user for ID Operator:', cleanIdOperator, 'Found:', user)
        if (!user) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: ID Operator "${cleanIdOperator}" tidak ditemukan`)
          continue
        }

        // Cari item input type berdasarkan keterangan (lowercase)
        const cleanKeteranganLower = cleanKeterangan.toLowerCase()
        const itemInputType = itemInputTypeMap.get(cleanKeteranganLower)
        if (!itemInputType) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Keterangan "${cleanKeterangan}" tidak ditemukan di Master Item Input Type`)
          continue
        }

        // Cari supplier berdasarkan id_konsumen (jika ada)
        let supplierId: string | undefined
        if (cleanIdKonsumen && cleanIdKonsumen !== '0') {
          const cleanIdKonsumenLower = cleanIdKonsumen.toLowerCase()
          const supplier = supplierMap.get(cleanIdKonsumenLower)
          if (supplier) {
            supplierId = supplier.id
          }
          // Jika supplier tidak ditemukan, tetap lanjut tanpa supplier
        }

        // Format data untuk database
        const stockInboundData = {
          code: cleanNoFaktur,
          date: parsedDate,
          itemInputTypeId: itemInputType.id,
          description: cleanKeterangan,
          createdById: user.id,
          supplierId: supplierId,
          created_at: new Date(),
          updated_at: new Date(),
        }

        // Cek duplikat berdasarkan kode (No Faktur)
        const existingStockInbound = existingStockInboundMap.get(cleanNoFaktur)

        if (existingStockInbound) {
          // Update existing stock inbound
          await prisma.stockInbound.update({
            where: { id: existingStockInbound.id },
            data: stockInboundData
          })
          results.success++
          results.details.push({
            row: i + 2,
            action: 'updated',
            noFaktur: cleanNoFaktur,
            tanggal: parsedDate.toLocaleDateString('id-ID'),
            operator: user.name,
            keterangan: cleanKeterangan
          })
        } else {
          // Create new stock inbound
          await prisma.stockInbound.create({
            data: stockInboundData
          })
          results.success++
          results.details.push({
            row: i + 2,
            action: 'created',
            noFaktur: cleanNoFaktur,
            tanggal: parsedDate.toLocaleDateString('id-ID'),
            operator: user.name,
            keterangan: cleanKeterangan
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
    console.error('Error importing stock inbound:', error)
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