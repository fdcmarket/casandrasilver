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
    const expectedHeaders = ['No Faktur', 'Tanggal', 'ID Operator', 'id_konsumen']
    
    const isValidHeaders = expectedHeaders.every(header => 
      headers.includes(header)
    )

    if (!isValidHeaders) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Format kolom tidak sesuai. Kolom yang diperlukan: No Faktur, Tanggal, ID Operator, id_konsumen' 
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
    const uniqueUserNos = new Set<string>()

    // First pass: collect unique data from Excel (kecuali customer, akan diquery individual)
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      if (!row || row.length === 0 || row.every(cell => cell === null || cell === undefined || cell === '')) {
        continue
      }

      const [
        noFaktur,
        tanggal,
        idOperator,
        idKonsumen
      ] = row

      if (noFaktur) uniqueNoFaktur.add(noFaktur.toString().trim())
      if (idOperator) uniqueUserNos.add(idOperator.toString().trim())
    }

    console.log('Unique data collected:', {
      noFaktur: Array.from(uniqueNoFaktur),
      userNos: Array.from(uniqueUserNos)
    })

    // Query data yang diperlukan (kecuali customer, akan diquery individual)
    const [users, existingSales, masterStatus] = await Promise.all([
      // Query User berdasarkan user_no
      prisma.user.findMany({
        where: {
          user_no: {
            in: Array.from(uniqueUserNos)
          }
        },
        select: { id: true, user_no: true, name: true }
      }),
      // Query existing Sales berdasarkan code
      prisma.sale.findMany({
        where: {
          code: {
            in: Array.from(uniqueNoFaktur)
          }
        },
        select: { id: true, code: true }
      }),
      // Query default status untuk sales dengan default "Completed"
      prisma.masterStatus.findFirst({
        where: {
          name: 'Completed'
        }
      })
    ])

    console.log('Query results:', {
      users: users.length,
      existingSales: existingSales.length,
      masterStatus: masterStatus?.name
    })

    // Buat mapping untuk cepat mencari data (kecuali customer)
    const userMap = new Map(users.map(user => [user.user_no, user]))
    const existingSaleMap = new Map(existingSales.map(sale => [sale.code, sale]))

    console.log('Mapping sizes:', {
      userMap: userMap.size,
      existingSaleMap: existingSaleMap.size
    })

    // Fungsi untuk parse tanggal format US "MM/DD/YY HH:MM" menjadi Date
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

    // Cache untuk customer yang sudah diquery (untuk menghindari query berulang)
    const customerCache = new Map<number, { id: string; name: string }>()

    // Fungsi untuk query customer individual - FIXED: handle customer_no sebagai Int
    const findCustomerByNo = async (customerNo: string): Promise<{ id: string; name: string } | null> => {
      // Convert string ke number
      const customerNoNumber = parseInt(customerNo)
      
      // Validasi: pastikan conversion berhasil
      if (isNaN(customerNoNumber)) {
        console.log(`Invalid customer_no: "${customerNo}" - not a number`)
        return null
      }

      // Cek cache dulu
      if (customerCache.has(customerNoNumber)) {
        return customerCache.get(customerNoNumber)!
      }

      try {
        const customer = await prisma.customer.findFirst({
          where: {
            customer_no: customerNoNumber, // Gunakan number, bukan string
            deleted_at: null // Hanya customer yang tidak dihapus
          },
          select: { id: true, customer_no: true, name: true }
        })

        if (customer) {
          // Simpan ke cache
          customerCache.set(customerNoNumber, { id: customer.id, name: customer.name })
          console.log(`Found customer: ${customer.name} (${customer.customer_no})`)
          return customer
        }
        
        console.log(`Customer not found for customer_no: ${customerNoNumber}`)
        return null
      } catch (error) {
        console.error(`Error querying customer ${customerNoNumber}:`, error)
        return null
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
          idKonsumen
        ] = row

        console.log('Processing row:', { noFaktur, tanggal, idOperator, idKonsumen })

        // Validasi data required
        if (!noFaktur) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: No Faktur wajib diisi`)
          continue
        }

        if (!tanggal) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Tanggal wajib diisi`)
          continue
        }

        if (!idOperator) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: ID Operator wajib diisi`)
          continue
        }

        // Clean data
        const cleanNoFaktur = noFaktur?.toString()?.trim() || ''
        const cleanIdOperator = idOperator?.toString()?.trim() || ''
        const cleanIdKonsumen = idKonsumen?.toString()?.trim() || ''

        // Parse tanggal
        let parsedDate: Date
        try {
          parsedDate = parseDate(tanggal.toString())
          
          if (isNaN(parsedDate.getTime())) {
            throw new Error('Tanggal tidak valid setelah parsing')
          }

          console.log('Final parsed date:', parsedDate.toISOString())

        } catch (dateError) {
          console.error(`Date parsing error on row ${i + 2}:`, dateError)
          results.failed++
          results.errors.push(`Baris ${i + 2}: Format tanggal tidak valid - "${tanggal}"`)
          continue
        }

        // Cari user berdasarkan user_no (ID Operator)
        const user = userMap.get(cleanIdOperator)
        console.log('Lookup user for ID Operator:', cleanIdOperator, 'Found:', user)
        // if (!user) {
        //   console.log(`User not found for ID Operator: ${cleanIdOperator}`)
        //   console.log('Available user_nos:', Array.from(userMap.keys()))
        //   results.failed++
        //   results.errors.push(`Baris ${i + 2}: ID Operator "${cleanIdOperator}" tidak ditemukan`)
        //   continue
        // }

        // Cari customer berdasarkan customer_no (QUERY INDIVIDUAL)
        let customerId: string | undefined
        let customerName = 'Tidak ada customer'
        
        if (cleanIdKonsumen && cleanIdKonsumen !== '') {
          console.log('Looking up customer for customer_no:', cleanIdKonsumen)
          const customer = await findCustomerByNo(cleanIdKonsumen)
          console.log('Customer lookup result:', customer)
          
          if (customer) {
            customerId = customer.id
            customerName = customer.name
          } else {
            // console.log(`Customer not found for customer_no: ${cleanIdKonsumen}`)
            // results.failed++
            // results.errors.push(`Baris ${i + 2}: Customer dengan customer_no "${cleanIdKonsumen}" tidak ditemukan`)
            // continue
          }
        }

        // Format data untuk database
        const saleData = {
          code: cleanNoFaktur,
          date: parsedDate,
          createdById: user?.id,
          customerId: customerId,
          userId: user?.id, // created_by_id dan user_id sama
          discount: 0, // Default discount
          totalPrice: 0, // Default total price, bisa diupdate nanti
          statusId: masterStatus?.id || undefined,
          created_at: new Date(),
          updated_at: new Date(),
        }

        // Cek duplikat berdasarkan kode (No Faktur)
        const existingSale = existingSaleMap.get(cleanNoFaktur)

        if (existingSale) {
          // Update existing sale
          await prisma.sale.update({
            where: { id: existingSale.id },
            data: saleData
          })
          results.success++
          results.details.push({
            row: i + 2,
            action: 'updated',
            noFaktur: cleanNoFaktur,
            tanggal: parsedDate.toLocaleDateString('id-ID'),
            operator: user.name,
            customer: customerName
          })
        } else {
          // Create new sale
          await prisma.sale.create({
            data: saleData
          })
          results.success++
          results.details.push({
            row: i + 2,
            action: 'created',
            noFaktur: cleanNoFaktur,
            tanggal: parsedDate.toLocaleDateString('id-ID'),
            operator: user.name,
            customer: customerName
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
    console.error('Error importing sales:', error)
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