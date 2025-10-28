import { prisma } from './prisma'

export async function logStockOpnameHistory({
  stockOpnameId,
  action,
  performedById,
  notes
}: {
  stockOpnameId: string
  action: string
  performedById?: string
  notes?: string
}) {
  return prisma.stockOpnameHistory.create({
    data: {
      stockOpnameId,
      action,
      performedById,
      notes
    }
  })
}
