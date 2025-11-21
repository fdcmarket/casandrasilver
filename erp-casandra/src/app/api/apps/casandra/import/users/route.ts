import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'
import * as XLSX from 'xlsx'
import bcrypt from 'bcryptjs'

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
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 })

    if (data.length < 2) {
      return NextResponse.json(
        { success: false, error: 'File Excel kosong' },
        { status: 400 }
      )
    }

    // Ambil header dan validasi
    const headers = data[0] as string[]
    const expectedHeaders = ['ID', 'Username', 'Password', 'status', 'aktif']
    
    const isValidHeaders = expectedHeaders.every(header => 
      headers.includes(header)
    )

    if (!isValidHeaders) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Format kolom tidak sesuai. Kolom yang diperlukan: ID, Username, Password, status, aktif' 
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

    // Ambil semua roles untuk mapping
    const roles = await prisma.role.findMany({
        where: {},
      })

    if (!roles || roles.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Data role tidak ditemukan di database' },
        { status: 400 }
      )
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
          externalId,
          username,
          password,
          status,
          aktif
        ] = row

        // Validasi data required
        if (!username) {
          results.failed++
          results.errors.push(`Baris ${i + 2}: Username wajib diisi`)
          continue
        }

        // Clean data
        const cleanExternalId = externalId?.toString()?.trim() || ''
        const cleanUsername = username?.toString()?.trim() || ''
        const cleanPassword = password?.toString()?.trim() || 'password' // default password
        const cleanStatus = status?.toString()?.trim() || ''
        const isActive = aktif?.toString()?.trim().toLowerCase() === 'y' || aktif?.toString()?.trim().toLowerCase() === 'yes'

        // Cari role berdasarkan status
        let roleId: string | undefined
        if (cleanStatus) {
          const role = roles.find(r => 
            r.name.toLowerCase() === cleanStatus.toLowerCase() || 
            r.id === cleanStatus
          )
          if (role) {
            roleId = role.id
          } else {
            results.failed++
            results.errors.push(`Baris ${i + 2}: Role "${cleanStatus}" tidak ditemukan`)
            continue
          }
        }

        // Generate email dari username
        const email = `${cleanUsername.toLowerCase().replace(/\s+/g, '.')}@casandraonline.com`

        // Hash password
        const hashedPassword = await bcrypt.hash(cleanPassword, 12)

        // Format data untuk database
        const userData: any = {
          name: cleanUsername,
          email: email,
          password: hashedPassword,
          roleId: roleId,
          created_at: new Date(),
          updated_at: new Date(),
        }

        // Jika tidak aktif, set deleted_at
        if (!isActive) {
          userData.deleted_at = new Date()
        }

        // Cek duplikat berdasarkan email
        const existingUser = await prisma.user.findFirst({
          where: {
            OR: [
              { email: userData.email },
              { name: userData.name }
            ]
          }
        })

        if (existingUser) {
          // Update existing user
          await prisma.user.update({
            where: { id: existingUser.id },
            data: userData
          })
          results.success++
          results.details.push({
            row: i + 2,
            action: 'updated',
            name: userData.name,
            email: userData.email,
            role: cleanStatus
          })
        } else {
          // Create new user - user_no akan di-generate oleh database trigger atau kita generate manual
          const newUser = await prisma.user.create({
            data: userData
          })

          // Generate user_no berdasarkan ID
          const userNo = `OP${cleanExternalId.padStart(2, '0')}`
          
          // Update user dengan user_no
          await prisma.user.update({
            where: { id: newUser.id },
            data: { user_no: userNo }
          })

          results.success++
          results.details.push({
            row: i + 2,
            action: 'created',
            name: userData.name,
            email: userData.email,
            role: cleanStatus,
            user_no: userNo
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
    console.error('Error importing users:', error)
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