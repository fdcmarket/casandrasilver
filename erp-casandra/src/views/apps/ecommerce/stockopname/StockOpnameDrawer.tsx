'use client'

import {
  Drawer, Box, Typography, IconButton,
  TextField, Button, CircularProgress, Autocomplete
} from '@mui/material'
import { useEffect, useState } from 'react'
import CloseIcon from '@mui/icons-material/Close'
import { useSession } from 'next-auth/react'

export default function StockOpnameDrawer({ open, onClose, opnameId }: {
  open: boolean
  onClose: () => void
  opnameId: string
}) {
  const [stockItems, setStockItems] = useState<any[]>([])
  const [selectedItem, setSelectedItem] = useState<any | null>(null)
  const [quantity, setQuantity] = useState<number | ''>('')
  const [loading, setLoading] = useState(false)
  const { data: session } = useSession()
  const userEmail = session?.user?.email

  // Autocomplete search
  const fetchItems = async (q: string) => {
    const res = await fetch(`/api/apps/casandra/stock-opname/items?search=${q}`)
    const j = await res.json()
    if (j.success) setStockItems(j.data)
  }

  useEffect(() => {
    if (open) fetchItems('')
  }, [open])

  const handleSave = async () => {
    if (!selectedItem || !quantity) {
      alert('Lengkapi data barang dan jumlah!')
      return
    }
    setLoading(true)
    try {
      const payload = {
        stockItemId: selectedItem.id,
        actualQuantity: Number(quantity),
        userEmail: userEmail
      }
      const res = await fetch(`/api/apps/casandra/stock-opname/${opnameId}/detail`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const j = await res.json()
      if (!j.success) {
        alert('Gagal simpan data: ' + j.error)
      } else {
        // Reset form setelah berhasil simpan, tanpa menutup drawer
        setSelectedItem(null)
        setQuantity('')
        setStockItems([])
        fetchItems('') // Refresh daftar items
        alert('Data berhasil disimpan! Silakan input barang berikutnya.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleClose = () => {
    // Reset form saat drawer ditutup
    setSelectedItem(null)
    setQuantity('')
    setStockItems([])
    onClose()
  }

  return (
    <Drawer anchor="right" open={open} onClose={handleClose}>
      <Box sx={{ width: 400, p: 3 }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">Input Barang Opname</Typography>
          <IconButton onClick={handleClose}><CloseIcon /></IconButton>
        </Box>

        {/* Manual Input */}
        <Autocomplete
          options={stockItems}
          getOptionLabel={(o) => `${o.code} - ${o.item_type?.name ?? ''}`}
          onInputChange={(e, v) => fetchItems(v)}
          onChange={(e, v) => setSelectedItem(v)}
          value={selectedItem}
          renderInput={(params) => <TextField {...params} label="Cari Barang" />}
        />

        {/* Jumlah */}
        <TextField
          label="Jumlah Aktual"
          type="number"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value === '' ? '' : Number(e.target.value))}
          sx={{ mt: 2 }}
          fullWidth
        />

        <Button
          variant="contained"
          sx={{ mt: 3 }}
          fullWidth
          disabled={loading}
          onClick={handleSave}
        >
          {loading ? <CircularProgress size={18} /> : 'Simpan'}
        </Button>

        <Button
          variant="outlined"
          sx={{ mt: 1 }}
          fullWidth
          onClick={handleClose}
        >
          Selesai
        </Button>
      </Box>
    </Drawer>
  )
}
