'use client'

import { useState } from 'react'
import { BottomNavigation, BottomNavigationAction, Paper } from '@mui/material'
import InventoryIcon from '@mui/icons-material/Inventory'
import PointOfSaleIcon from '@mui/icons-material/PointOfSale'
import BottomSheetMenu from './BottomSheetMenu'

const BottomNav = () => {
  const [openMenu, setOpenMenu] = useState<'barang' | 'transaksi' | null>(null)

  return (
    <>
      <Paper
        sx={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          display: { xs: 'block', md: 'none' },
          zIndex: 2000
        }}
        elevation={10}
      >
        <BottomNavigation
          showLabels
          sx={{
            position: 'fixed',
            bottom: 0,
            left: 0,
            right: 0
          }}
        >
          <BottomNavigationAction
            label="Barang"
            icon={<InventoryIcon />}
            onClick={() => setOpenMenu('barang')}
          />

          <BottomNavigationAction
            label="Transaksi"
            icon={<PointOfSaleIcon />}
            onClick={() => setOpenMenu('transaksi')}
          />
        </BottomNavigation>
      </Paper>

      <BottomSheetMenu openMenu={openMenu} onClose={() => setOpenMenu(null)} />
    </>
  )
}

export default BottomNav
