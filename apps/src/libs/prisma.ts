// lib/prisma.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = global as unknown as { prisma: PrismaClient }

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: ['query', 'error', 'warn'], // opsional, buat debug
  })

// --- Middleware Soft Delete ---
// Ini akan mengubah semua query 'delete' dan 'deleteMany' menjadi 'update' dan 'updateMany'
prisma.$use(async (params, next) => {
  if (params.action === 'delete') {
    params.action = 'update'
    params.args.data = { deleted_at: new Date() }
  }
  
  if (params.action === 'deleteMany') {
    params.action = 'updateMany'
    if (params.args.data) {
      params.args.data['deleted_at'] = new Date()
    } else {
      params.args.data = { deleted_at: new Date() }
    }
  }

  (BigInt.prototype as any).toJSON = function () {
    return Number(this)
  }

  // Ini akan menambahkan kondisi 'where' pada setiap query find
  if (['findUnique', 'findFirst', 'findMany', 'count'].includes(params.action)) {
    if (params.args.where) {
      if (!params.args.where.deleted_at) {
        params.args.where['deleted_at'] = null
      }
    } else {
      params.args.where = { deleted_at: null }
    }
  }

  return next(params)
})

// --- Akhir Middleware ---

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma
}
