'use client'

import Link from 'next/link'
import { Drawer, List, ListItemButton, ListItemIcon, ListItemText } from '@mui/material'

const menuBarang = [
  { label: 'Daftar Stok Barang', href: '/apps/barang/stok/list', icon: 'tabler-list-details' },
  { label: 'Kelola Stok', href: '/apps/barang/stok/manage', icon: 'tabler-edit' },
  { label: 'Stok Masuk', href: '/apps/casandra/stok/stok-masuk', icon: 'tabler-arrow-down-circle' },
  { label: 'Stok Keluar', href: '/apps/casandra/stok/stok-keluar', icon: 'tabler-arrow-up-circle' },
  { label: 'Stok Opname', href: '/apps/casandra/stok/stokopname', icon: 'tabler-clipboard-check' },
  { label: 'Histori Barang', href: '/apps/casandra/stok/history-barang', icon: 'tabler-clock' }
]

const menuTransaksi = [
  { label: 'Daftar Pembelian', href: '/apps/casandra/transaksi/pembelian', icon: 'tabler-shopping-cart-plus' },
  { label: 'Pengelolaan Barang Pembelian', href: '/apps/casandra/transaksi/pembelian/kelola', icon: 'tabler-tools' },
  { label: 'Kelola Barang Rusak', href: '/apps/casandra/transaksi/pembelian/barang-rusak', icon: 'tabler-alert-circle' },
  { label: 'Daftar Penjualan', href: '/apps/casandra/transaksi/penjualan/', icon: 'tabler-cash' },
  { label: 'Layanan', href: '/apps/casandra/transaksi/layanan/', icon: 'tabler-tool' },
  { label: 'Pesanan', href: '/apps/casandra/transaksi/order/', icon: 'tabler-file-invoice' }
]

const BottomSheetMenu = ({ openMenu, onClose }) => {
  const menus = openMenu === 'barang' ? menuBarang : menuTransaksi

  return (
    <Drawer
      anchor="bottom"
      open={!!openMenu}
      onClose={onClose}
      PaperProps={{
        sx: { borderTopLeftRadius: 14, borderTopRightRadius: 14, paddingBottom: 3 }
      }}
    >
      <List>
        {menus.map(item => (
          <ListItemButton
            key={item.href}
            component={Link}
            href={item.href}
            onClick={onClose}
          >
            <ListItemIcon>
              <i className={item.icon} />
            </ListItemIcon>
            <ListItemText primary={item.label} />
          </ListItemButton>
        ))}
      </List>
    </Drawer>
  )
}

export default BottomSheetMenu
