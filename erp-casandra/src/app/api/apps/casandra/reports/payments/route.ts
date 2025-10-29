// apps/casandra/api/reports/payments/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')
    const paymentType = searchParams.get('paymentType')
    const shouldExport = searchParams.get('export') === 'true'

    // Build where conditions
    const dateFilter = {
      gte: startDate ? new Date(startDate) : undefined,
      lte: endDate ? new Date(endDate + 'T23:59:59.999Z') : undefined
    }

    // Fetch data from all transaction types
    const [sales, purchases, orders, services] = await Promise.all([
      // Sales
      prisma.sale.findMany({
        where: {
          deleted_at: null,
          date: dateFilter,
          ...(paymentType && paymentType !== 'all' ? { 
            paymentType: { 
              name: { contains: paymentType, mode: 'insensitive' } 
            } 
          } : {})
        },
        include: {
          paymentType: true,
          bank: true,
          customer: true
        }
      }),

      // Purchases
      prisma.purchase.findMany({
        where: {
          deleted_at: null,
          date: dateFilter,
          ...(paymentType && paymentType !== 'all' ? { 
            paymentType: { 
              name: { contains: paymentType, mode: 'insensitive' } 
            } 
          } : {})
        },
        include: {
          paymentType: true,
          bank: true
        }
      }),

      // Orders
      prisma.order.findMany({
        where: {
          deleted_at: null,
          date: dateFilter,
          ...(paymentType && paymentType !== 'all' ? { 
            dpPaymentType: { 
              name: { contains: paymentType, mode: 'insensitive' } 
            } 
          } : {})
        },
        include: {
          dpPaymentType: true,
          dpBank: true,
          customer: true
        }
      }),

      // Service Transactions
      prisma.serviceTransaction.findMany({
        where: {
          deleted_at: null,
          date: dateFilter,
          ...(paymentType && paymentType !== 'all' ? { 
            paymentType: { 
              name: { contains: paymentType, mode: 'insensitive' } 
            } 
          } : {})
        },
        include: {
          paymentType: true,
          bank: true
        }
      })
    ])

    // Transform data for summary
    const allPayments = [
      ...sales.map(s => ({
        type: 'sale' as const,
        paymentType: s.paymentType?.name || 'Unknown',
        bank: s.bank?.name,
        amount: Number(s.totalPrice),
        paidAmount: Number(s.paidAmount || 0)
      })),
      ...purchases.map(p => ({
        type: 'purchase' as const,
        paymentType: p.paymentType?.name || 'Unknown',
        bank: p.bank?.name,
        amount: Number(p.paidAmount || 0), // For purchases, paidAmount is the relevant amount
        paidAmount: Number(p.paidAmount || 0)
      })),
      ...orders.map(o => ({
        type: 'order' as const,
        paymentType: o.dpPaymentType?.name || 'Unknown',
        bank: o.dpBank?.name,
        amount: Number(o.totalAmount),
        paidAmount: Number(o.dpAmount || 0)
      })),
      ...services.map(st => ({
        type: 'service' as const,
        paymentType: st.paymentType?.name || 'Unknown',
        bank: st.bank?.name,
        amount: Number(st.amount),
        paidAmount: Number(st.paidAmount || 0)
      }))
    ]

    // Group by payment type for summary
    const summary = Object.values(
      allPayments.reduce((acc: any, payment) => {
        const key = payment.paymentType
        if (!acc[key]) {
          acc[key] = {
            paymentType: key,
            totalAmount: 0,
            transactionCount: 0,
            banks: {}
          }
        }
        
        acc[key].totalAmount += payment.amount
        acc[key].transactionCount += 1

        // Group by bank for this payment type
        if (payment.bank) {
          if (!acc[key].banks[payment.bank]) {
            acc[key].banks[payment.bank] = {
              bankName: payment.bank,
              totalAmount: 0,
              transactionCount: 0
            }
          }
          acc[key].banks[payment.bank].totalAmount += payment.amount
          acc[key].banks[payment.bank].transactionCount += 1
        }

        return acc
      }, {})
    ).map((item: any) => ({
      ...item,
      banks: Object.values(item.banks)
    }))

    // Transform data for detail table
    const details = [
      ...sales.map(s => ({
        id: s.id,
        transactionType: 'sale' as const,
        code: s.code,
        date: s.date,
        customerName: s.customer?.name,
        paymentType: s.paymentType?.name || 'Unknown',
        bankName: s.bank?.name,
        amount: Number(s.totalPrice),
        paidAmount: Number(s.paidAmount || 0),
        paymentDate: s.paymentDate
      })),
      ...purchases.map(p => ({
        id: p.id,
        transactionType: 'purchase' as const,
        code: p.code,
        date: p.date,
        supplierName: 'Supplier', // You might want to add supplier relation
        paymentType: p.paymentType?.name || 'Unknown',
        bankName: p.bank?.name,
        amount: Number(p.paidAmount || 0),
        paidAmount: Number(p.paidAmount || 0),
        paymentDate: p.paymentDate
      })),
      ...orders.map(o => ({
        id: o.id,
        transactionType: 'order' as const,
        code: o.code,
        date: o.date,
        customerName: o.customer?.name,
        paymentType: o.dpPaymentType?.name || 'Unknown',
        bankName: o.dpBank?.name,
        amount: Number(o.totalAmount),
        paidAmount: Number(o.dpAmount || 0),
        paymentDate: o.paymentDate
      })),
      ...services.map(st => ({
        id: st.id,
        transactionType: 'service' as const,
        code: st.code,
        date: st.date,
        customerName: st.customer_name,
        paymentType: st.paymentType?.name || 'Unknown',
        bankName: st.bank?.name,
        amount: Number(st.amount),
        paidAmount: Number(st.paidAmount || 0),
        paymentDate: st.paymentDate
      }))
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

    if (shouldExport) {
      // Implement Excel export logic here
      // You can use libraries like exceljs or xlsx
      return NextResponse.json({
        success: true,
        message: 'Export feature coming soon'
      })
    }

    return NextResponse.json({
      success: true,
      data: {
        summary,
        details
      }
    })

  } catch (error) {
    console.error('Error fetching payment report:', error)
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    )
  }
}
