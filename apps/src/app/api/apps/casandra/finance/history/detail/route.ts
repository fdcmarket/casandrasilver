import { prisma } from '../../../../../../../libs/prisma'
import { NextRequest, NextResponse } from "next/server"

type TransactionDetail = {
  id: string
  type: 'PEMBELIAN' | 'PENJUALAN' | 'PEMASUKAN' | 'PENGELUARAN' | 'ONGKOS'
  description: string
  amount: number
  code?: string
  time?: string
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const date = searchParams.get("date")

  if (!date) {
    return NextResponse.json(
      { error: "Parameter date diperlukan" },
      { status: 400 }
    )
  }

  try {
    const targetDate = new Date(date)
    const nextDate = new Date(targetDate)
    nextDate.setDate(nextDate.getDate() + 1)

    // Query semua transaksi pada tanggal yang dipilih
    const [
      purchases,
      sales,
      incomes,
      expenses,
      services
    ] = await Promise.all([
      // Pembelian (Purchases) - DIPERBAIKI: include items untuk hitung total
      prisma.purchase.findMany({
        where: {
          date: {
            gte: targetDate,
            lt: nextDate
          },
          deleted_at: null
        },
        include: {
          purchaseType: {
            select: {
              name: true
            }
          },
          items: {
            select: {
              price: true,
              quantity: true
            }
          }
        },
        orderBy: { date: 'asc' }
      }),

      // Penjualan (Sales)
      prisma.sale.findMany({
        where: {
          date: {
            gte: targetDate,
            lt: nextDate
          },
          deleted_at: null
        },
        select: {
          id: true,
          code: true,
          date: true,
          totalPrice: true,
          customer: {
            select: {
              name: true
            }
          }
        },
        orderBy: { date: 'asc' }
      }),

      // Pemasukan (Incomes)
      prisma.income.findMany({
        where: {
          date: {
            gte: targetDate,
            lt: nextDate
          },
          deleted_at: null
        },
        select: {
          id: true,
          code: true,
          date: true,
          amount: true,
          description: true
        },
        orderBy: { date: 'asc' }
      }),

      // Pengeluaran (Expenses)
      prisma.expense.findMany({
        where: {
          date: {
            gte: targetDate,
            lt: nextDate
          },
          deleted_at: null
        },
        select: {
          id: true,
          code: true,
          date: true,
          amount: true,
          description: true
        },
        orderBy: { date: 'asc' }
      }),

      // Ongkos (Service Transactions)
      prisma.serviceTransaction.findMany({
        where: {
          date: {
            gte: targetDate,
            lt: nextDate
          },
          deleted_at: null
        },
        select: {
          id: true,
          code: true,
          date: true,
          amount: true,
          description: true,
          service_type: true,
          item_name: true
        },
        orderBy: { date: 'asc' }
      })
    ])

    // Format data menjadi struktur yang konsisten
    const transactionDetails: TransactionDetail[] = []

    // Process Purchases - DIPERBAIKI: Hitung total dari items
    purchases.forEach(purchase => {
      // Hitung total price dari semua items
      const totalAmount = purchase.items.reduce((sum, item) => {
        return sum + (Number(item.price) * item.quantity)
      }, 0)

      if (totalAmount > 0) {
        transactionDetails.push({
          id: purchase.id,
          type: 'PEMBELIAN',
          description: `Pembelian ${purchase.purchaseType?.name || 'Barang'}`,
          amount: totalAmount,
          code: purchase.code,
          time: purchase.date.toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })
        })
      }
    })

    // Process Sales
    sales.forEach(sale => {
      if (Number(sale.totalPrice) > 0) {
        transactionDetails.push({
          id: sale.id,
          type: 'PENJUALAN',
          description: `Penjualan kepada ${sale.customer?.name || 'Pelanggan'}`,
          amount: Number(sale.totalPrice),
          code: sale.code,
          time: sale.date.toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })
        })
      }
    })

    // Process Incomes
    incomes.forEach(income => {
      if (Number(income.amount) > 0) {
        transactionDetails.push({
          id: income.id,
          type: 'PEMASUKAN',
          description: income.description || 'Pemasukan Lainnya',
          amount: Number(income.amount),
          code: income.code,
          time: income.date.toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })
        })
      }
    })

    // Process Expenses
    expenses.forEach(expense => {
      if (Number(expense.amount) > 0) {
        transactionDetails.push({
          id: expense.id,
          type: 'PENGELUARAN',
          description: expense.description || 'Pengeluaran Lainnya',
          amount: Number(expense.amount),
          code: expense.code,
          time: expense.date.toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })
        })
      }
    })

    // Process Services
    services.forEach(service => {
      if (Number(service.amount) > 0) {
        transactionDetails.push({
          id: service.id,
          type: 'ONGKOS',
          description: `${service.service_type} - ${service.item_name || 'Tanpa Nama Item'}`,
          amount: Number(service.amount),
          code: service.code,
          time: service.date.toLocaleTimeString('id-ID', { 
            hour: '2-digit', 
            minute: '2-digit' 
          })
        })
      }
    })

    // Urutkan berdasarkan waktu
    transactionDetails.sort((a, b) => {
      if (!a.time || !b.time) return 0
      return a.time.localeCompare(b.time)
    })

    return NextResponse.json({
      date: date,
      totalTransactions: transactionDetails.length,
      transactions: transactionDetails
    })

  } catch (error) {
    console.error("Error fetching transaction details:", error)
    return NextResponse.json(
      { error: "Gagal mengambil detail transaksi" },
      { status: 500 }
    )
  }
}
