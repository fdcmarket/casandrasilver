'use client'

import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, TextField, CircularProgress, Box, Autocomplete
} from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { useSession } from 'next-auth/react'
import { BrowserMultiFormatReader } from '@zxing/browser'

interface StockItem {
  id: string
  code: string
  item_type: { name: string }
  kadar: { code: string }
}

export default function InputDetailModal({
  open,
  opnameId,
  onClose
}: {
  open: boolean
  opnameId: string
  onClose: () => void
}) {
  const { data: session } = useSession()
  const userEmail = session?.user?.email

  const [loading, setLoading] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [selectedItem, setSelectedItem] = useState<StockItem | null>(null)
  const [quantity, setQuantity] = useState<number | ''>('')
  const [search, setSearch] = useState('')
  const videoRef = useRef<HTMLVideoElement>(null)

  // Fetch stock items untuk autocomplete
  useEffect(() => {
    if (open) fetchStockItems('')
  }, [open])

  const fetchStockItems = async (q: string) => {
    try {
      const res = await fetch(`/api/apps/casandra/stock-item?search=${encodeURIComponent(q)}`)
      const j = await res.json()
      if (j.success) setStockItems(j.data)
    } catch (e) {
      console.error(e)
    }
  }

  // --- Barcode Scanner ---
  useEffect(() => {
    if (!scanning || !open) return
    const reader = new BrowserMultiFormatReader()
    let stop = false

    const start = async () => {
      try {
        const devices = await reader.listVideoInputDevices()
        const deviceId = devices[0]?.deviceId
        await reader.decodeFromVideoDevice(deviceId, videoRef.current!, (result, err) => {
          if (stop) return
          if (result) {
            stop = true
            const code = result.getText()
            handleBarcodeDetected(code)
            reader.reset()
            setScanning(false)
          }
        })
      } catch (err) {
        console.error(err)
        alert('Tidak bisa mengakses kamera')
      }
    }

    start()
    return () => {
      stop = true
      reader.reset()
    }
  }, [scanning, open])

  const handleBarcodeDetected = async (barcode: string) => {
    setSearch(barcode)
    const res = await fetch(`/api/apps/casandra/stock-item?search=${barcode}`)
    const j = await res.json()
    if (j.data?.length > 0) setSelectedItem(j.data[0])
  }

  // --- Simpan Detail ---
  const onSave = async () => {
    if (!selectedItem) {
      alert('Pilih barang terlebih dahulu')
      return
    }
    if (quantity === '' || Number(quantity) <= 0) {
      alert('Jumlah harus diisi')
      return
    }

    setLoading(true)
    try {
      const payload = {
        stockItemId: selectedItem.id,
        actualQuantity: Number(quantity),
        userEmail
      }

      const res = await fetch(`/api/apps/casandra/stock-opname/${opnameId}/detail`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const j = await res.json()
      if (!j.success) alert('Gagal: ' + j.error)
      else onClose()
    } catch (e) {
      console.error(e)
      alert('Terjadi kesalahan saat menyimpan')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth>
      <DialogTitle>Tambah Barang Opname</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {/* Scan Barcode */}
        {scanning ? (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <video ref={videoRef} style={{ width: '100%' }} />
            <Button variant="outlined" onClick={() => setScanning(false)}>Stop Scan</Button>
          </Box>
        ) : (
          <Button variant="outlined" onClick={() => setScanning(true)}>
            Scan Barcode
          </Button>
        )}

        {/* Autocomplete Manual */}
        <Autocomplete
          options={stockItems}
          getOptionLabel={(o) => `${o.code} - ${o.item_type?.name ?? ''}`}
          loading={stockItems.length === 0}
          value={selectedItem}
          onInputChange={(e, v) => {
            setSearch(v)
            fetchStockItems(v)
          }}
          onChange={(e, v) => setSelectedItem(v)}
          renderInput={(params) => (
            <TextField {...params} label="Cari Barang (kode/nama)" fullWidth />
          )}
        />

        {/* Input Jumlah */}
        <TextField
          label="Jumlah Aktual"
          type="number"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value === '' ? '' : Number(e.target.value))}
          fullWidth
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Batal</Button>
        <Button onClick={onSave} disabled={loading}>
          {loading ? <CircularProgress size={18} /> : 'Simpan'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}
