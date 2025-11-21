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
      raw: false, // Ini yang penting! untuk mendapatkan string asli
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
      // Query MasterItemInputType berdasarkan nama yang ada di Excel
      prisma.masterItemInputType.findMany({
        where: {
          name: {
            in: Array.from(uniqueKeterangan)
          }
        }
      }),
      // Query User berdasarkan user_no yang ada di Excel
      prisma.user.findMany({
        where: {
          user_no: {
            in: Array.from(uniqueUserNos)
          }
        },
        select: { id: true, user_no: true, name: true }
      }),
      // Query Supplier berdasarkan nama yang ada di Excel
      prisma.masterSupplier.findMany({
        where: {
          name: {
            in: Array.from(uniqueSuppliers)
          }
        },
        select: { id: true, name: true }
      }),
      // Query existing StockInbound berdasarkan kode yang ada di Excel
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

    // Fungsi untuk parse tanggal format "23/10/25 00.00"
    const parseCustomDate = (dateString: string): Date => {
      try {
        // Format: "23/10/25 00.00"
        const [datePart, timePart] = dateString.split(' ')
        const [day, month, year] = datePart.split('/')
        
        // Convert 2-digit year to 4-digit year (assume 2000s)
        const fullYear = 2000 + parseInt(year)
        
        // Parse time part "00.00"
        const [hours, minutes] = timePart.split('.').map(Number)
        
        return new Date(fullYear, parseInt(month) - 1, parseInt(day), hours, minutes)
      } catch (error) {
        throw new Error(`Format tanggal tidak valid: ${dateString}`)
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

        // Clean data - pastikan semua sebagai string
        const cleanNoFaktur = noFaktur?.toString()?.trim() || ''
        const cleanIdOperator = idOperator?.toString()?.trim() || ''
        const cleanIdKonsumen = idKonsumen?.toString()?.trim() || ''
        const cleanKeterangan = keterangan?.toString()?.trim() || ''

        // Parse tanggal format "23/10/25 00.00"
        let parsedDate: Date
        try {
          const dateString = tanggal.toString().trim()
          
          // Cek jika format sesuai "DD/MM/YY HH.mm"
          if (dateString.match(/^\d{2}\/\d{2}\/\d{2} \d{2}\.\d{2}$/)) {
            parsedDate = parseCustomDate(dateString)
          } else {
            // Jika masih berupa serial number Excel, convert ke date
            if (!isNaN(parseFloat(dateString))) {
              // Convert Excel serial number to JavaScript Date
              const excelSerial = parseFloat(dateString)
              const excelEpoch = new Date(1899, 11, 30) // Excel epoch date
              parsedDate = new Date(excelEpoch.getTime() + (excelSerial * 24 * 60 * 60 * 1000))
            } else {
              // Coba parse sebagai format JavaScript Date
              const jsDate = new Date(dateString)
              if (isNaN(jsDate.getTime())) {
                throw new Error('Format tanggal tidak dikenali')
              }
              parsedDate = jsDate
            }
          }

          if (isNaN(parsedDate.getTime())) {
            throw new Error('Tanggal tidak valid')
          }
        } catch (dateError) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Format tanggal tidak valid - "${tanggal}" (harus: DD/MM/YY HH.mm)`)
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