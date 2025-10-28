import { prisma } from '../../../../../../libs/prisma'
import { NextRequest, NextResponse } from "next/server"
import { Decimal } from "@prisma/client/runtime/library"

type DailyFinance = {
  date: string
  uangAwal: number
  totalPembelian: number
  totalPenjualan: number
  totalPemasukan: number
  totalPengeluaran: number
  totalOngkos: number
  uangAkhir: number
}

type AggregateResult = {
  date: string
  totalIncome: number
  totalExpense: number
  totalSales: number
  totalPurchases: number
  totalServices: number
}

// Helper function untuk group data by date secara manual
function groupByDate<T>(
  data: T[],
  dateField: keyof T,
  amountField: keyof T
): Map<string, number> {
  const map = new Map<string, number>()
  
  data.forEach(item => {
    const date = item[dateField] as unknown as Date
    const amount = item[amountField] as unknown as number | Decimal
    
    if (date) {
      const dateStr = date.toISOString().split("T")[0]
      const currentAmount = map.get(dateStr) || 0
      map.set(dateStr, currentAmount + Number(amount || 0))
    }
  })
  
  return map
}

// Helper untuk menghitung total pembelian dari items
function calculatePurchaseTotal(purchases: any[]): Map<string, number> {
  const map = new Map<string, number>()
  
  purchases.forEach(purchase => {
    const date = purchase.date as Date
    if (date) {
      const dateStr = date.toISOString().split("T")[0]
      const totalAmount = purchase.items.reduce((sum: number, item: any) => {
        return sum + (Number(item.price) * item.quantity)
      }, 0)
      
      const currentAmount = map.get(dateStr) || 0
      map.set(dateStr, currentAmount + totalAmount)
    }
  })
  
  return map
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const startDate = searchParams.get("startDate")
  const endDate = searchParams.get("endDate")
  const page = parseInt(searchParams.get("page") || "1", 10)
  const limit = parseInt(searchParams.get("limit") || "10", 10)
  const skip = (page - 1) * limit

  try {
    const where: any = {}
    if (startDate && endDate) {
      where.date = {
        gte: new Date(startDate),
        lte: new Date(endDate),
      }
    }

    // --- 1️⃣ Query semua data transaksi secara paralel ---
    const [
      incomes,
      expenses,
      sales,
      purchases,
      services
    ] = await Promise.all([
      // Incomes
      prisma.income.findMany({
        where,
        select: {
          date: true,
          amount: true,
        },
        orderBy: { date: "asc" }
      }),
      
      // Expenses
      prisma.expense.findMany({
        where,
        select: {
          date: true,
          amount: true,
        },
        orderBy: { date: "asc" }
      }),
      
      // Sales
      prisma.sale.findMany({
        where,
        select: {
          date: true,
          totalPrice: true,
        },
        orderBy: { date: "asc" }
      }),
      
      // Purchases - DIPERBAIKI: include items untuk hitung total yang benar
      prisma.purchase.findMany({
        where,
        include: {
          items: {
            select: {
              price: true,
              quantity: true
            }
          }
        },
        orderBy: { date: "asc" }
      }),
      
      // Services
      prisma.serviceTransaction.findMany({
        where,
        select: {
          date: true,
          amount: true,
        },
        orderBy: { date: "asc" }
      })
    ])

    // --- 2️⃣ Group data secara manual dengan TypeScript ---
    const incomeMap = groupByDate(incomes, 'date', 'amount')
    const expenseMap = groupByDate(expenses, 'date', 'amount')
    const salesMap = groupByDate(sales, 'date', 'totalPrice')
    const purchaseMap = calculatePurchaseTotal(purchases) // DIPERBAIKI: gunakan fungsi baru
    const serviceMap = groupByDate(services, 'date', 'amount')

    // --- 3️⃣ Gabungkan semua tanggal unik ---
    const allDateStrs = Array.from(
      new Set([
        ...Array.from(incomeMap.keys()),
        ...Array.from(expenseMap.keys()),
        ...Array.from(salesMap.keys()),
        ...Array.from(purchaseMap.keys()),
        ...Array.from(serviceMap.keys()),
      ])
    ).sort()

    // --- 4️⃣ Buat struktur data aggregate ---
    const dateMap = new Map<string, AggregateResult>()

    allDateStrs.forEach(dateStr => {
      dateMap.set(dateStr, {
        date: dateStr,
        totalIncome: incomeMap.get(dateStr) || 0,
        totalExpense: expenseMap.get(dateStr) || 0,
        totalSales: salesMap.get(dateStr) || 0,
        totalPurchases: purchaseMap.get(dateStr) || 0,
        totalServices: serviceMap.get(dateStr) || 0,
      })
    })

    // --- 5️⃣ Konversi ke array dan urutkan berdasarkan tanggal ---
    const allDates = Array.from(dateMap.values())
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

    const totalCount = allDates.length
    const paginatedDates = allDates.slice(skip, skip + limit)

    // --- 6️⃣ Hitung saldo awal sebelum halaman ini ---
    let prevBalance = 0
    for (let i = 0; i < skip && i < allDates.length; i++) {
      const data = allDates[i]
      const totalPemasukan = data.totalIncome + data.totalSales
      const totalPengeluaran = data.totalExpense + data.totalPurchases
      const totalOngkos = data.totalServices

      prevBalance += totalPemasukan + totalOngkos - totalPengeluaran
    }

    // --- 7️⃣ Buat hasil akhir ---
    const result: DailyFinance[] = []
    let currentBalance = prevBalance

    for (const data of paginatedDates) {
      const totalPemasukan = data.totalIncome + data.totalSales
      const totalPengeluaran = data.totalExpense + data.totalPurchases
      const totalOngkos = data.totalServices

      const uangAwal = currentBalance
      const uangAkhir = uangAwal + totalPemasukan + totalOngkos - totalPengeluaran

      result.push({
        date: data.date,
        uangAwal,
        totalPembelian: data.totalPurchases,
        totalPenjualan: data.totalSales,
        totalPemasukan,
        totalPengeluaran,
        totalOngkos,
        uangAkhir,
      })

      currentBalance = uangAkhir
    }

    return NextResponse.json({
      data: result,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    })
  } catch (error) {
    console.error("Error fetching finance history:", error)
    return NextResponse.json(
      { error: "Gagal mengambil histori keuangan" }, 
      { status: 500 }
    )
  }
}
