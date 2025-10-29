import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { prisma } from '../../../../../libs/prisma'

export async function POST(request: NextRequest) {
  try {
    // Parse JSON data instead of FormData
    let requestData

    try {
      requestData = await request.json()
    } catch (parseError) {
      console.error('Error parsing JSON:', parseError)
      return NextResponse.json({ error: 'Invalid JSON format' }, { status: 400 })
    }

    // Extract and validate form fields
    const generateCode = requestData.code || false
    const userEmail = requestData.user_email || ''
    const kodeJenisId = requestData.kode_jenis_id || ''
    const kodeKadarId = requestData.kode_kadar_id || ''
    const berat = requestData.berat || 0

    console.log('Received request data:', {
      generateCode,
      userEmail,
      kodeJenisId,
      kodeKadarId,
      berat
    })

    // Validate required fields
    if (!userEmail.trim() || !kodeJenisId.trim() || !kodeKadarId.trim() || !berat) {
      return NextResponse.json(
        {
          error: 'Missing required fields',
          details: {
            userEmail: !userEmail.trim() ? 'missing' : 'ok',
            kodeJenisId: !kodeJenisId.trim() ? 'missing' : 'ok',
            kodeKadarId: !kodeKadarId.trim() ? 'missing' : 'ok',
            berat: !berat ? 'missing' : 'ok'
          }
        },
        { status: 400 }
      )
    }

    // Validate weight
    if (isNaN(berat) || berat <= 0) {
      return NextResponse.json(
        { error: 'Invalid weight value. Weight must be a positive number.', received: berat },
        { status: 400 }
      )
    }

    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: userEmail },
      select: { id: true, name: true }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found', email: userEmail }, { status: 404 })
    }

    // Verify that kode_jenis_id and kode_kadar_id exist
    const [jenisExists, kadarExists] = await Promise.all([
      prisma.masterItemType.findFirst({
        where: { id: kodeJenisId },
        select: { id: true, code: true, name: true }
      }),
      prisma.masterKadar.findUnique({
        where: { id: kodeKadarId },
        select: { id: true, code: true, rate: true, price: true }
      })
    ])

    if (!jenisExists) {
      return NextResponse.json({ error: 'Invalid item type ID', id: kodeJenisId }, { status: 400 })
    }

    if (!kadarExists) {
      return NextResponse.json({ error: 'Invalid kadar ID', id: kodeKadarId }, { status: 400 })
    }

    // Generate unique stock code
    const stockCode = generateCode

    // Create stock item in database
    const newStockItem = await prisma.stockItem.create({
      data: {
        code: generateCode,
        item_type_id: kodeJenisId,
        kadar_id: kodeKadarId,
        image_path_url: null, // Set to null since we removed file upload
        berat: berat,
        created_by_id: user.id
      },
      include: {
        created_by: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        item_type: {
          select: {
            id: true,
            code: true,
            name: true
          }
        },
        kadar: {
          select: {
            id: true,
            code: true,
            rate: true,
            price: true
          }
        }
      }
    })

    // Calculate total value
    const totalValue = Number(newStockItem.berat) * Number(newStockItem.kadar.price)

    return NextResponse.json({
      success: true,
      message: 'Stock item created successfully',
      data: {
        id: newStockItem.id,
        code: newStockItem.code,
        weight: Number(newStockItem.berat),
        image: newStockItem.image_path_url,
        totalValue: totalValue,
        createdBy: newStockItem.created_by,
        itemType: newStockItem.item_type,
        kadar: newStockItem.kadar,
        createdAt: newStockItem.created_at.toISOString() // Convert to string
      }
    })
  } catch (error) {
    console.error('Error creating stock item:', error)

    return NextResponse.json(
      {
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  } finally {
    await prisma.$disconnect()
  }
}
