import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'
import * as XLSX from 'xlsx'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
console.log('Received file:', file)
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
console.log('Processing file:', file.name)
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
console.log('Excel data rows:', data.length - 1)
    // Ambil header dan validasi
    const headers = data[0] as string[]
    const expectedHeaders = ['ID', 'Username', 'No_telpon', 'Email', 'Tgl_lahir', 'status', 'No_member']
    
    const isValidHeaders = expectedHeaders.every(header => 
      headers.includes(header)
    )

    if (!isValidHeaders) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Format kolom tidak sesuai. Kolom yang diperlukan: ID, Username, No_telpon, Email, Tgl_lahir, status, No_member' 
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
console.log('Starting to process rows')
    // Ambil master customer types
    const customerTypes = await prisma.masterCustomerType.findMany({
      where: {},
    })
    const memberType = customerTypes.find(type => type.code === 'M')
    const umuType = customerTypes.find(type => type.code === 'U')
console.log('Master customer types:', customerTypes)
    if (!memberType || !umuType) {
      return NextResponse.json(
        { success: false, error: 'Master customer type tidak ditemukan' },
        { status: 500 }
      )
    }

    console.log('Member type:', memberType)
    // Process each row
    for (let i = 0; i < rows.length; i++) {
        console.log(`Processing row on for ${i + 2}`)
      const row = rows[i]
      if (row.length === 0) continue

      try {
        const [
          externalId,
          username,
          noTelpon,
          email,
          tglLahir,
          status,
          noMember
        ] = row
console.log(`Row ${i + 2} data:`, { externalId, username, noTelpon, email, tglLahir, status, noMember })
        // Validasi data required
        if (!username || !noTelpon) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Nama dan No. Telepon wajib diisi`)
          continue
        }

        // Tentukan typeId berdasarkan status dan no_member
        let typeId: string
        
        if (status === 'U') {
          typeId = umuType.id
        } else if (noMember) {
          typeId = memberType.id
        } else {
          // Default ke UMUM jika tidak ada status dan no_member
          typeId = umuType.id
        }
console.log(`Determined typeId for row ${i + 2}:`, typeId)
        // Format data untuk database
        const customerData = {
          name: username?.toString()?.trim() || '',
          phone: noTelpon?.toString()?.trim() || '',
          email: email?.toString()?.trim() || undefined,
          no_member: noMember ? parseInt(noMember.toString().trim(), 10) || undefined : undefined,
          typeId: typeId,
          created_at: new Date(),
          updated_at: new Date(),
          customer_no: externalId ? parseInt(externalId.toString().trim(), 10) || undefined : undefined,
        }
console.log(`Processing row ${i + 2}:`, customerData)
        // Cek duplikat berdasarkan phone atau email
        const existingCustomer = await prisma.customer.findFirst({
          where: {
            OR: [
              { phone: customerData.phone },
              ...(customerData.email ? [{ email: customerData.email }] : [])
            ]
          }
        })
console.log(`Existing customer for row ${i + 2}:`, existingCustomer)
        if (existingCustomer) {
          // Update existing customer
          await prisma.customer.update({
            where: { id: existingCustomer.id },
            data: {
              ...customerData,
              updated_at: new Date()
            }
          })
          results.success++
          results.details.push({
            row: i + 2,
            action: 'updated',
            name: customerData.name,
            phone: customerData.phone
          })
        } else {
          // Create new customer
          await prisma.customer.create({
            data: customerData
          })
          results.success++
          results.details.push({
            row: i + 2,
            action: 'created',
            name: customerData.name,
            phone: customerData.phone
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
    console.error('Error importing customers:', error)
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