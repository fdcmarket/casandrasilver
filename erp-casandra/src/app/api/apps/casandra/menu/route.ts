import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '../../../../../libs/prisma'

export async function GET(request: NextRequest) {
  try {
    // Get user session (sesuaikan dengan auth system Anda)
    // const session = await getServerSession()
    // if (!session?.user?.email) {
    //   return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    // }

    // Untuk demo, kita akan menggunakan user ID dari query parameter
    // Dalam production, gunakan session
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json({ success: false, error: 'User ID required' }, { status: 400 })
    }

    // Get user with role and menus
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
        deleted_at: null
      },
      include: {
        role: {
          include: {
            roleMenus: {
              include: {
                menu: true
              },
              where: {
                menu: {
                  deleted_at: null
                }
              }
            }
          }
        }
      }
    })

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 })
    }

    if (!user.role) {
      return NextResponse.json({ success: false, error: 'User role not found' }, { status: 404 })
    }

    // Structure menus based on role permissions
    const userMenus = await buildUserMenu(user.role.roleMenus)

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role.name
        },
        menus: userMenus
      }
    })

  } catch (error) {
    console.error('Error fetching user menu:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Internal server error'
      },
      { status: 500 }
    )
  }
}

// Function to build menu structure based on role permissions
async function buildUserMenu(roleMenus: any[]) {
  // Define all available menus with their permissions
  const allMenus = {
    dashboard: {
      label: 'Dashboard',
      icon: 'tabler-dashboard',
      items: [
        { href: '/dashboard/stok', label: 'Ringkasan Stok', icon: 'tabler-package', roles: ['owner', 'manager', 'operator', 'admin'] },
        { href: '/dashboard/penjualan', label: 'Ringkasan Penjualan', icon: 'tabler-chart-bar', roles: ['owner', 'manager', 'admin'] },
        { href: '/dashboard/pembelian', label: 'Ringkasan Pembelian', icon: 'tabler-shopping-cart', roles: ['owner', 'manager', 'admin'] },
        { href: '/dashboard/notifikasi', label: 'Notifikasi Penting', icon: 'tabler-bell', roles: ['owner', 'manager', 'operator', 'admin'] }
      ]
    },
    dataBarang: {
      label: 'Data Barang',
      items: [
        { href: '/apps/barang/stok/list', label: 'Daftar Stok Barang', icon: 'tabler-list-details', roles: ['owner', 'manager', 'operator', 'admin'] },
        { href: '/apps/barang/stok/manage', label: 'Kelola Stok', icon: 'tabler-edit', roles: ['owner', 'manager', 'operator'] },
        { href: '/apps/casandra/stok/stok-masuk', label: 'Stok Masuk', icon: 'tabler-arrow-down-circle', roles: ['owner', 'manager', 'operator'] },
        { href: '/apps/casandra/stok/stok-keluar', label: 'Stok Keluar', icon: 'tabler-arrow-up-circle', roles: ['owner', 'manager', 'operator'] },
        { href: '/apps/casandra/stok/stokopname', label: 'Stok Opname', icon: 'tabler-clipboard-check', roles: ['owner', 'manager', 'admin'] },
        { href: '/apps/casandra/stok/history-barang', label: 'Histori Barang', icon: 'tabler-clock', roles: ['owner', 'manager', 'admin'] }
      ]
    },
    dataTransaksi: {
      label: 'Data Transaksi',
      items: [
        { href: '/apps/casandra/transaksi/pembelian', label: 'Daftar Pembelian', icon: 'tabler-shopping-cart-plus', roles: ['owner', 'manager', 'operator', 'admin'] },
        { href: '/apps/casandra/transaksi/pembelian/kelola', label: 'Pengelolaan Barang Pembelian', icon: 'tabler-tools', roles: ['owner', 'manager', 'operator'] },
        { href: '/apps/casandra/transaksi/pembelian/barang-rusak', label: 'Kelola Barang Rusak', icon: 'tabler-alert-circle', roles: ['owner', 'manager', 'operator'] },
        { href: '/apps/casandra/transaksi/penjualan/', label: 'Daftar Penjualan', icon: 'tabler-cash', roles: ['owner', 'manager', 'operator', 'admin'] },
        { href: '/apps/casandra/transaksi/layanan/', label: 'Layanan', icon: 'tabler-tool', roles: ['owner', 'manager', 'operator'] },
        { href: '/apps/casandra/transaksi/order/', label: 'Pesanan', icon: 'tabler-file-invoice', roles: ['owner', 'manager', 'operator', 'admin'] }
      ]
    },
    konsumen: {
      label: 'Konsumen',
      items: [
        { href: '/apps/casandra/master/customer', label: 'Kelola Data Konsumen', icon: 'tabler-users', roles: ['owner', 'manager', 'admin'] },
        { href: '/konsumen/riwayat', label: 'Riwayat Transaksi Konsumen', icon: 'tabler-history', roles: ['owner', 'manager', 'admin'] }
      ]
    },
    pengaturan: {
      label: 'Pengaturan',
      items: [
        { href: '/pengaturan/profil', label: 'Profil Pengguna', icon: 'tabler-user', roles: ['owner', 'manager', 'operator', 'admin'] },
        { href: '/pengaturan/toko', label: 'Pengaturan Toko', icon: 'tabler-building-store', roles: ['owner'] },
        { href: '/pengaturan/pengguna', label: 'Manajemen Pengguna', icon: 'tabler-user-plus', roles: ['owner', 'admin'] },
        { href: '/pengaturan/menu', label: 'Manajemen Menu', icon: 'tabler-settings', roles: ['owner', 'admin'] }
      ]
    },
    dataKeuangan: {
      label: 'Data Keuangan',
      items: [
        { href: '/apps/casandra/keuangan/pemasukan', label: 'Pemasukan', icon: 'tabler-arrow-down-left', roles: ['owner', 'manager', 'admin'] },
        { href: '/apps/casandra/keuangan/pengeluaran', label: 'Pengeluaran', icon: 'tabler-arrow-up-right', roles: ['owner', 'manager', 'admin'] },
        { href: '/apps/casandra/keuangan/alur-kas', label: 'Arus Kas', icon: 'tabler-trending-up', roles: ['owner', 'manager', 'admin'] },
        { href: '/apps/casandra/keuangan/riwayat', label: 'Akumulasi Keuangan', icon: 'tabler-chart-pie', roles: ['owner', 'manager', 'admin'] },
        { href: '/keuangan/piutang', label: 'Hitung Piutang', icon: 'tabler-calculator', roles: ['owner', 'manager', 'admin'] }
      ]
    },
    bantuan: {
      label: 'Bantuan',
      items: [
        { href: '/bantuan/chatbot', label: 'Chatbot AI', icon: 'tabler-robot', roles: ['owner', 'manager', 'operator', 'admin'] },
        { href: '/bantuan/faq', label: 'Dokumentasi / FAQ', icon: 'tabler-help-circle', roles: ['owner', 'manager', 'operator', 'admin'] }
      ]
    },
    dataMaster: {
      label: 'Data Master',
      items: [
        { href: '/apps/casandra/master/kadar', label: 'Master Kadar', icon: 'tabler-percentage', roles: ['owner', 'admin'] },
        { href: '/apps/casandra/master/jenis-input-barang', label: 'Master Jenis Input Barang', icon: 'tabler-category', roles: ['owner', 'admin'] },
        { href: '/apps/casandra/master/jenis-pelanggan', label: 'Master Jenis Konsumen', icon: 'tabler-user-star', roles: ['owner', 'admin'] },
        { href: '/apps/casandra/master/jenis-barang', label: 'Master Jenis Barang', icon: 'tabler-tags', roles: ['owner', 'admin'] },
        { href: '/apps/casandra/master/jenis-pembelian-barang', label: 'Master Jenis Pembelian Barang', icon: 'tabler-flag', roles: ['owner', 'admin'] },
        { href: '/apps/casandra/master/supplier', label: 'Master Supplier', icon: 'tabler-truck', roles: ['owner', 'admin'] }
      ]
    }
  }

  // Get user role from the first roleMenu (assuming user has one role)
  const userRole = roleMenus[0]?.role?.name || 'operator'

  // Filter menus based on user role
  const filteredMenus: any = {}

  Object.keys(allMenus).forEach(key => {
    const menuSection = allMenus[key as keyof typeof allMenus]
    const filteredItems = menuSection.items.filter((item: any) => 
      item.roles.includes(userRole)
    )

    if (filteredItems.length > 0) {
      filteredMenus[key] = {
        ...menuSection,
        items: filteredItems
      }
    }
  })

  return filteredMenus
}
