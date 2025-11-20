const { PrismaClient } = require('@prisma/client')
const { faker } = require('@faker-js/faker')
const { Decimal } = require('@prisma/client/runtime/library')

const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

async function main() {
  const hashedPassword = await bcrypt.hash('password123', 10)

  await prisma.role.createMany({
    data: [{ name: 'owner' }, { name: 'admin' }, { name: 'operator' }, { name: 'manager' }],
    skipDuplicates: true
  })

  const ownerRole = await prisma.role.findFirst({ where: { name: 'owner' } })
  const adminRole = await prisma.role.findFirst({ where: { name: 'admin' } })
  const managerole = await prisma.role.findFirst({ where: { name: 'manager' } })
  const operatorRole = await prisma.role.findFirst({ where: { name: 'operator' } })

  await prisma.user.createMany({
    data: [
      {
        name: 'Owner User',
        email: 'owner@erp.com',
        password: hashedPassword,
        roleId: ownerRole?.id
      },
      {
        name: 'Admin User',
        email: 'admin@erp.com',
        password: hashedPassword,
        roleId: adminRole?.id
      },
      {
        name: 'Operator User',
        email: 'operator@erp.com',
        password: hashedPassword,
        roleId: operatorRole?.id
      }
    ],
    skipDuplicates: true
  })

  await prisma.masterKadar.createMany({
    data: [
      { code: 'A', rate: 925, price: 35000 },
      { code: 'B', rate: 70, price: 35000 },
      { code: 'LM', rate: 100, price: 1000000 },
      { code: 'S', rate: 0, price: 1000 }
    ],
    skipDuplicates: true
  })

  await prisma.masterTransactionType.createMany({
    data: [
      { code: 'PG', name: 'Expense' },
      { code: 'PM', name: 'Income' },
      { code: 'PR', name: 'Withdrawal' },
      { code: 'ST', name: 'Deposit' },
      { code: 'TR', name: 'Bank Transfer' }
    ],
    skipDuplicates: true
  })

  // === MasterCustomerType ===
  await prisma.masterCustomerType.createMany({
    data: [
      { code: 'M', name: 'Member' },
      { code: 'U', name: 'Umum' }
    ],
    skipDuplicates: true
  })

  // === MasterStatus ===
  await prisma.masterStatus.createMany({
    data: [
      { code: 'NEW', name: 'New' },
      { code: 'CANCEL', name: 'Cancelled' },
      { code: 'DONE', name: 'Completed' }
    ],
    skipDuplicates: true
  })

  await prisma.masterItemType.createMany({
    data: [
      { code: 'AN', name: 'Anting' },
      { code: 'CN', name: 'Cincin' },
      { code: 'GL', name: 'Gelang Golong' },
      { code: 'GR', name: 'Gelang Rantai' },
      { code: 'GW', name: 'Giwang' },
      { code: 'KL', name: 'Kalung' },
      { code: 'KY', name: 'Kalung Koye' },
      { code: 'LM', name: 'Emas LM' },
      { code: 'LN', name: 'Liontin' }
    ],
    skipDuplicates: true
  })

  console.log('✅ Seed data inserted successfully with bcrypt passwords!')

  await prisma.MasterItemInputType.createMany({
    data: [
      { code: 'CC', name: 'cucian', description: "barang yang di beli dari pelanggan", fee:10000, price: 35000 },
      { code: 'PB', name: 'pembelian baru', description: 'barang yang di beli dari supplier', fee:10000, price: 45000 },
    ],
    skipDuplicates: true
  })

  await prisma.MasterSupplier.createMany({
    data: [
      { name: 'Supplier 1', address: 'jalan Pramuka', phone: '0831131313', email: 'supplier1@email.com' },
      { name: 'Supplier 2 ', address: 'jalan jakarta', phone: '0831131313', email: 'supplier2@email.com' }
    ],
    skipDuplicates: true
  })

  await prisma.MasterPurchaseType.createMany({
    data: [
      { name: 'Pembelian Barang Lain', code: 'PBL' },
      { name: 'Pembelian Konsumen', code: 'PBK' }
    ],
    skipDuplicates: true
  })

  // Dapatkan kembali customer types setelah create
  const updatedCustomerTypes = await prisma.masterCustomerType.findMany()

  // Fungsi helper untuk mendapatkan typeId berdasarkan code
  const getTypeIdByCode = code => {
    const type = updatedCustomerTypes.find(t => t.code === code)
    return type ? type.id : null
  }

  await prisma.Customer.createMany({
    data: [
      {
        name: 'Budi Santoso',
        phone: '081234567890',
        address: 'Jl. Merdeka No. 123, Jakarta',
        email: 'budi.santoso@email.com',
        no_member: 'M001',
        typeId: getTypeIdByCode('M')
      },
      {
        name: 'Siti Rahayu',
        phone: '082345678901',
        address: 'Jl. Sudirman No. 45, Bandung',
        email: 'siti.rahayu@email.com',
        no_member: 'M002',
        typeId: getTypeIdByCode('M')
      },
      {
        name: 'Ahmad Fauzi',
        phone: '083456789012',
        address: 'Jl. Gatot Subroto No. 67, Surabaya',
        email: 'ahmad.fauzi@email.com',
        no_member: 'MOO3',
        typeId: getTypeIdByCode('M')
      },
      {
        name: 'Dewi Lestari',
        phone: '084567890123',
        address: 'Jl. Thamrin No. 89, Yogyakarta',
        email: 'dewi.lestari@email.com',
        no_member: null, // Bukan member
        typeId: getTypeIdByCode('U')
      },
      {
        name: 'Rudi Hermawan',
        phone: '085678901234',
        address: 'Jl. Asia Afrika No. 10, Bekasi',
        email: 'rudi.hermawan@email.com',
        no_member: null,
        typeId: getTypeIdByCode('U')
      }
    ],
    skipDuplicates: true
  })

  // --- Ambil data master ---
  const users = await prisma.user.findMany()
  const itemTypes = await prisma.masterItemType.findMany()
  const kadars = await prisma.masterKadar.findMany()
  const purchaseTypes = await prisma.masterPurchaseType.findMany()
  const suppliers = await prisma.masterSupplier.findMany()
  const itemInputTypes = await prisma.masterItemInputType.findMany()

  // --- 1. StockItem (10 data) ---
  await prisma.stockItem.createMany({
    data: Array.from({ length: 10 }).map((_, i) => ({
      code: `STOCK-${1000 + i}`,
      item_type_id: itemTypes[i % itemTypes.length].id,
      kadar_id: kadars[i % kadars.length].id,
      image_path_url: faker.image.urlLoremFlickr({ category: 'jewelry' }),
      berat: new Decimal(faker.number.float({ min: 1, max: 50, precision: 0.01 })),
      created_by_id: users[i % users.length].id
    }))
  })

  // // --- 2. Purchase + PurchaseItem (20 Purchase x 4 Item = 80) ---
  // for (let p = 0; p < 20; p++) {
  //   const purchase = await prisma.purchase.create({
  //     data: {
  //       code: `PUR-${2000 + p}`,
  //       date: faker.date.recent({ days: 30 }),
  //       createdById: users[p % users.length].id,
  //       purchaseTypeId: purchaseTypes[p % purchaseTypes.length].id
  //     }
  //   })

  //   await prisma.purchaseItem.createMany({
  //     data: Array.from({ length: 4 }).map(() => ({
  //       purchaseId: purchase.id,
  //       weight: new Decimal(faker.number.float({ min: 1, max: 20, precision: 0.01 })),
  //       potongan: new Decimal(faker.number.float({ min: 0, max: 2, precision: 0.01 })),
  //       quantity: faker.number.int({ min: 1, max: 5 }),
  //       price: new Decimal(faker.number.float({ min: 50000, max: 500000, precision: 0.01 })),
  //       status: faker.helpers.arrayElement(['stok', 'barang_rusak'])
  //     }))
  //   })
  // }

  // // --- 3. StockInbound + StockInboundDetail (20 Inbound x 6 Detail = 120) ---
  // const stockItems = await prisma.stockItem.findMany()

  // let barcodeCounter = 1

  // for (let s = 0; s < 20; s++) {
  //   const inbound = await prisma.stockInbound.create({
  //     data: {
  //       code: `INB-${3000 + s}`,
  //       date: faker.date.recent({ days: 20 }),
  //       itemInputTypeId: itemInputTypes[s % itemInputTypes.length].id,
  //       description: faker.commerce.productDescription(),
  //       createdById: users[s % users.length].id,
  //       supplierId: suppliers[s % suppliers.length].id
  //     }
  //   })

  //   await prisma.stockInboundDetail.createMany({
  //     data: Array.from({ length: 6 }).map((_, i) => ({
  //       stockInboundId: inbound.id,
  //       stockItemId: stockItems[(s * 6 + i) % stockItems.length].id,
  //       note: faker.lorem.sentence(),
  //       model: faker.commerce.product(),
  //       imageUrl: faker.image.urlLoremFlickr({ category: 'jewelry' }),
  //       barcode: String(barcodeCounter++).padStart(7, '0'), // ✅ padded integer barcode
  //       status: faker.helpers.arrayElement(['ok', 'rusak']),
  //       weight: new Decimal(faker.number.float({ min: 1, max: 30, precision: 0.01 })),
  //       masterSupplierId: suppliers[i % suppliers.length].id,
  //       masterItemInputTypeId: itemInputTypes[i % itemInputTypes.length].id,
  //       quantity: faker.number.int({ min: 1, max: 3 })
  //     }))
  //   })
  // }

  // // --- Seed Sales ---
  // const stockDetails = await prisma.stockInboundDetail.findMany({
  //   take: 20 // ambil sample stok
  // })

  // for (let i = 0; i < 10; i++) {
  //   const sale = await prisma.sale.create({
  //     data: {
  //       date: faker.date.recent({ days: 30 }),
  //       discount: new Decimal(faker.number.float({ min: 0, max: 200, precision: 0.01 })),
  //       totalPrice: new Decimal(0), // nanti dihitung setelah items masuk
  //       code: `TPJ-${4000 + i}`,
  //       createdById: users[i % users.length].id,
  //       customerId: (await prisma.customer.findMany())[i % 5].id,
  //       items: {
  //         create: Array.from({ length: faker.number.int({ min: 1, max: 5 }) }).map(() => {
  //           const stock = faker.helpers.arrayElement(stockDetails)
  //           const qty = faker.number.int({ min: 1, max: 3 })
  //           const price = faker.number.float({ min: 10000, max: 50000, precision: 0.01 })
  //           const cuttingFee = faker.number.float({ min: 0, max: 5000, precision: 0.01 })
  //           const subtotal = qty * price + cuttingFee

  //           return {
  //             itemId: stock.id,
  //             quantity: qty,
  //             price: new Decimal(price),
  //             cutting_fee: new Decimal(cuttingFee),
  //             subtotal: new Decimal(subtotal)
  //           }
  //         })
  //       }
  //     },
  //     include: { items: true }
  //   })

  //   // hitung total dari items
  //   const total = sale.items.reduce((acc, it) => acc + parseFloat(it.subtotal.toString()), 0)
  //   await prisma.sale.update({
  //     where: { id: sale.id },
  //     data: { totalPrice: new Decimal(total) }
  //   })
  // }

  console.log('✅ Seed Sales done')
}

main()
  .then(async () => {
    await prisma.$disconnect()
  })
  .catch(async e => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
