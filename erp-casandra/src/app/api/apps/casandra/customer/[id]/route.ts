import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { prisma } from '../../../../../../libs/prisma'

// GET - Get single customer by ID
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const customer = await prisma.customer.findUnique({
      where: { id: params.id },
      include: {
        type: true // Include customer type data
      }
    })

    if (!customer) {
      return NextResponse.json({ success: false, error: 'Data customer tidak ditemukan' }, { status: 404 })
    }

    return NextResponse.json({ success: true, data: customer })
  } catch (error) {
    console.error('Error fetching customer:', error)

    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update customer
export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { name, address, phone, email, typeId, no_member } = await request.json()

    // Validation
    if (!name || !phone || !typeId) {
      return NextResponse.json({ 
        success: false, 
        error: 'Nama, telepon, dan tipe customer harus diisi' 
      }, { status: 400 })
    }

    // Check if customer exists
    const existingCustomer = await prisma.customer.findUnique({
      where: { id: params.id }
    })

    if (!existingCustomer) {
      return NextResponse.json({ 
        success: false, 
        error: 'Data customer tidak ditemukan' 
      }, { status: 404 })
    }

    // Check if phone already exists (excluding current customer)
    const existingPhone = await prisma.customer.findFirst({
      where: {
        phone,
        id: { not: params.id }
      }
    })

    if (existingPhone) {
      return NextResponse.json({ 
        success: false, 
        error: 'Nomor telepon sudah digunakan oleh customer lain' 
      }, { status: 400 })
    }

    // Check if customer type exists
    const customerType = await prisma.masterCustomerType.findUnique({
      where: { id: typeId }
    })

    if (!customerType) {
      return NextResponse.json({ 
        success: false, 
        error: 'Tipe customer tidak valid' 
      }, { status: 400 })
    }

    // Update customer
    const updatedCustomer = await prisma.customer.update({
      where: { id: params.id },
      data: {
        name,
        address,
        phone,
        email,
        typeId,
        no_member,
        updated_at: new Date()
      },
      include: {
        type: true
      }
    })

    return NextResponse.json({
      success: true,
      data: updatedCustomer,
      message: 'Data customer berhasil diperbarui'
    })
  } catch (error) {
    console.error('Error updating customer:', error)

    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}

// DELETE - Delete customer
export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Check if customer exists
    const existingCustomer = await prisma.customer.findUnique({
      where: { id: params.id },
      include: {
        sales: {
          take: 1 // Just check if there are any sales
        },
        orders: {
          take: 1 // Just check if there are any orders
        },
        Receivable: {
          take: 1 // Just check if there are any receivables
        }
      }
    })

    if (!existingCustomer) {
      return NextResponse.json({ 
        success: false, 
        error: 'Data customer tidak ditemukan' 
      }, { status: 404 })
    }

    // Check if customer is used in sales, orders, or receivables
    if (existingCustomer.sales.length > 0 || 
        existingCustomer.orders.length > 0 || 
        existingCustomer.Receivable.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Tidak dapat menghapus customer karena sudah memiliki transaksi (penjualan, order, atau piutang)'
        },
        { status: 400 }
      )
    }

    // Soft delete customer (set deleted_at)
    await prisma.customer.update({
      where: { id: params.id },
      data: {
        deleted_at: new Date()
      }
    })

    return NextResponse.json({
      success: true,
      message: 'Data customer berhasil dihapus'
    })
  } catch (error) {
    console.error('Error deleting customer:', error)

    return NextResponse.json({ 
      success: false, 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}