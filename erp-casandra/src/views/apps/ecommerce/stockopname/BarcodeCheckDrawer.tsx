'use client'

import {
  Drawer,
  Box,
  Typography,
  TextField,
  IconButton,
  CircularProgress,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Button,
  Divider,
  Chip,
  Alert
} from '@mui/material'
import { useEffect, useState, useRef } from 'react'
import { QrCodeScanner, CheckCircle, Cancel } from '@mui/icons-material'
import { useSession } from 'next-auth/react'

// Import html5-qrcode dengan benar
import { Html5QrcodeScanner } from 'html5-qrcode'

interface BarcodeItem {
  id: string
  barcode: string
  model?: string
  note?: string
  quantity: number
  status?: string
  isMissing?: boolean
  isSold?: boolean
}

export default function BarcodeCheckDrawer({
  open,
  opnameId,
  detailId,
  onClose
}: {
  open: boolean
  opnameId: string
  detailId: string
  onClose: () => void
}) {
  const { data: session } = useSession()
  const userEmail = session?.user?.email

  const [items, setItems] = useState<BarcodeItem[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [scanMessage, setScanMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  
  const scannerRef = useRef<Html5QrcodeScanner | null>(null)
  const scannerContainerRef = useRef<HTMLDivElement>(null)

  // === Fetch daftar barcode ===
  const fetchItems = async () => {
    if (!open) return
    setLoading(true)
    try {
      const res = await fetch(
        `/api/apps/casandra/stock-opname/${opnameId}/detail/${detailId}/barcodes?search=${search}`
      )
      const j = await res.json()
      if (j.success) {
        // Set semua item sebagai isMissing=true secara default
        const itemsWithMissing = j.data.map((item: BarcodeItem) => ({
          ...item,
          isMissing: true // Default semua item sebagai hilang
        }))
        setItems(itemsWithMissing)
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      fetchItems()
    } else {
      // Cleanup ketika drawer ditutup
      stopScanner()
    }
  }, [open])

  // === Start QR Scanner ===
  const startScanner = async () => {
    if (!scannerContainerRef.current) return
    
    setCameraError(null)
    setScanMessage(null)
    
    try {
      // Clean up previous scanner
      if (scannerRef.current) {
        await scannerRef.current.clear()
        scannerRef.current = null
      }

      // Pastikan elemen untuk scanner ada
      const qrReaderElement = document.getElementById('qr-reader')
      if (!qrReaderElement) {
        throw new Error('Scanner container not found')
      }

      // Kosongkan elemen scanner sebelumnya
      qrReaderElement.innerHTML = ''

      scannerRef.current = new Html5QrcodeScanner(
        'qr-reader',
        {
          qrbox: {
            width: 250,
            height: 250,
          },
          fps: 5,
          aspectRatio: 1.0,
        },
        false // verbose mode off
      )

      await scannerRef.current.render(
        (decodedText) => {
          // Berhasil scan
          handleScanResult(decodedText)
        },
        (error) => {
          // Error handling (biasanya untuk debugging)
          console.log('Scan error:', error)
        }
      )
      
      setScanning(true)
    } catch (err) {
      console.error('Error starting scanner:', err)
      setCameraError('Tidak dapat mengakses kamera. Pastikan izin kamera sudah diberikan.')
      setScanning(false)
    }
  }

  // === Stop QR Scanner ===
  const stopScanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.clear()
      } catch (err) {
        console.error('Error stopping scanner:', err)
      }
      scannerRef.current = null
    }
    setScanning(false)
    setScanMessage(null)
  }

  // === Handle scan result - HANYA terima barcode yang ada di daftar ===
  const handleScanResult = (barcode: string) => {
    // Cek apakah barcode ada di daftar items
    const existingItem = items.find((i) => i.barcode === barcode)
    
    if (existingItem) {
      // Jika ada di daftar, tandai sebagai TIDAK HILANG (isMissing=false)
      setItems(prev => 
        prev.map(item => 
          item.barcode === barcode 
            ? { ...item, isMissing: false, status: 'stok' }
            : item
        )
      )
      
      // Tampilkan pesan sukses
      setScanMessage({
        type: 'success',
        text: `✓ ${barcode} - Berhasil ditandai sebagai ADA`
      })
      
      // Hapus pesan setelah 2 detik
      setTimeout(() => setScanMessage(null), 2000)
      
    } else {
      // Jika TIDAK ada di daftar, tampilkan pesan error
      setScanMessage({
        type: 'error', 
        text: `✗ ${barcode} - Tidak ditemukan dalam daftar`
      })
      
      // Hapus pesan setelah 3 detik
      setTimeout(() => setScanMessage(null), 3000)
    }
  }

  // === Toggle scanner ===
  const handleToggleScan = async () => {
    if (scanning) {
      await stopScanner()
    } else {
      setScanning(true)
      // Beri waktu untuk state update dan DOM render
      setTimeout(() => {
        startScanner()
      }, 300)
    }
  }

  // === Cleanup on unmount ===
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error)
      }
    }
  }, [])

  // === Handle input manual (Enter) - HANYA terima yang ada di daftar ===
  const handleManualInput = () => {
    if (!search.trim()) return
    
    // Cek apakah barcode ada di daftar items
    const existingItem = items.find((i) => i.barcode === search.trim())
    
    if (existingItem) {
      // Jika ada di daftar, tandai sebagai TIDAK HILANG (isMissing=false)
      setItems(prev => 
        prev.map(item => 
          item.barcode === search.trim()
            ? { ...item, isMissing: false, status: 'stok' }
            : item
        )
      )
      
      // Tampilkan pesan sukses
      setScanMessage({
        type: 'success',
        text: `✓ ${search.trim()} - Berhasil ditandai sebagai ADA`
      })
    } else {
      // Jika TIDAK ada di daftar, tampilkan pesan error
      setScanMessage({
        type: 'error',
        text: `✗ ${search.trim()} - Tidak ditemukan dalam daftar`
      })
    }
    
    setSearch('') // Clear input
    // Hapus pesan setelah 3 detik
    setTimeout(() => setScanMessage(null), 3000)
  }

  // === Ubah status barang ===
  const toggleMissing = (id: string, missing: boolean) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, isMissing: missing, status: missing ? 'barang_hilang' : 'stok' }
          : i
      )
    )
  }

  // === Simpan hasil ===
  const saveChanges = async () => {
    setUpdating(true)
    try {
      const res = await fetch(
        `/api/apps/casandra/stock-opname/${opnameId}/detail/${detailId}/barcodes/check`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userEmail, items })
        }
      )
      const j = await res.json()
      if (j.success) {
        alert('Pengecekan barcode berhasil disimpan.')
        onClose()
      } else {
        alert('Gagal menyimpan: ' + j.error)
      }
    } catch (e) {
      console.error(e)
      alert('Terjadi kesalahan saat menyimpan.')
    } finally {
      setUpdating(false)
    }
  }

  // === Warna status ===
  const getStatusChip = (item: BarcodeItem) => {
    if (item.isMissing)
      return <Chip size="small" color="error" icon={<Cancel />} label="Hilang" />
    return <Chip size="small" color="success" icon={<CheckCircle />} label="Ada" />
  }

  // === Hitung statistik ===
  const totalItems = items.length
  const foundItems = items.filter(item => !item.isMissing).length
  const missingItems = items.filter(item => item.isMissing).length

  return (
    <Drawer anchor='right' open={open} onClose={onClose} sx={{ width: 400 }}>
      <Box sx={{ width: 400, p: 2, height: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Typography variant='h6' gutterBottom>
          Pengecekan Barang Berdasarkan Barcode
        </Typography>

        {/* Statistik */}
        <Box sx={{ display: 'flex', gap: 2, mb: 2, justifyContent: 'space-between' }}>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h6" color="primary">{foundItems}</Typography>
            <Typography variant="caption">Ditemukan</Typography>
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h6" color="error">{missingItems}</Typography>
            <Typography variant="caption">Hilang</Typography>
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h6" color="text.primary">{totalItems}</Typography>
            <Typography variant="caption">Total</Typography>
          </Box>
        </Box>

        {/* Input manual barcode */}
        <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
          <TextField
            fullWidth
            label='Input Barcode Manual'
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleManualInput()}
            placeholder='Ketik barcode lalu tekan Enter'
          />
          <IconButton color='primary' onClick={handleManualInput}>
            <CheckCircle />
          </IconButton>
        </Box>

        {/* Tombol scan */}
        <Button
          fullWidth
          variant={scanning ? 'outlined' : 'contained'}
          color='secondary'
          startIcon={<QrCodeScanner />}
          sx={{ mb: 2 }}
          onClick={handleToggleScan}
          disabled={loading}
        >
          {scanning ? 'Tutup Kamera' : 'Scan Barcode via Kamera'}
        </Button>

        {/* Pesan hasil scan */}
        {scanMessage && (
          <Alert 
            severity={scanMessage.type} 
            sx={{ mb: 2 }}
            onClose={() => setScanMessage(null)}
          >
            {scanMessage.text}
          </Alert>
        )}

        {/* Scanner kamera */}
        {scanning && (
          <Box sx={{ mb: 2, position: 'relative' }}>
            {cameraError ? (
              <Box 
                sx={{ 
                  height: 300, 
                  display: 'flex', 
                  flexDirection: 'column',
                  alignItems: 'center', 
                  justifyContent: 'center',
                  bgcolor: 'grey.100',
                  borderRadius: 1,
                  p: 2,
                  textAlign: 'center'
                }}
              >
                <Typography color="error" variant="body2" gutterBottom>
                  {cameraError}
                </Typography>
                <Button 
                  variant="outlined" 
                  size="small" 
                  onClick={startScanner}
                >
                  Coba Lagi
                </Button>
              </Box>
            ) : (
              <Box 
                sx={{ 
                  height: 300, 
                  overflow: 'hidden', 
                  borderRadius: 1,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  bgcolor: 'black',
                  position: 'relative'
                }}
              >
                {/* Container untuk scanner - HARUS ada */}
                <div 
                  id="qr-reader" 
                  ref={scannerContainerRef}
                  style={{ 
                    width: '100%', 
                    height: '100%',
                    minHeight: '300px'
                  }}
                ></div>
                
                {/* Overlay instructions */}
                <Box 
                  sx={{ 
                    position: 'absolute', 
                    top: 0, 
                    left: 0, 
                    right: 0, 
                    textAlign: 'center', 
                    color: 'white',
                    background: 'rgba(0,0,0,0.5)',
                    p: 1,
                    zIndex: 10
                  }}
                >
                  <Typography variant="caption">
                    Arahkan kamera ke barcode/QR code
                  </Typography>
                </Box>

                {/* Scanning box overlay */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: 250,
                    height: 250,
                    border: '2px solid #00ff00',
                    borderRadius: 2,
                    pointerEvents: 'none',
                    zIndex: 5
                  }}
                />
              </Box>
            )}
          </Box>
        )}

        {/* List data - Scrollable area */}
        <Box sx={{ flex: 1, overflow: 'auto' }}>
          <Divider sx={{ mb: 1 }} />
          <Typography variant='subtitle2' color='text.secondary' sx={{ mb: 1 }}>
            Daftar Barang ({totalItems})
          </Typography>
          
          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
              <CircularProgress size={24} />
            </Box>
          ) : (
            <List dense sx={{ maxHeight: 400, overflow: 'auto' }}>
              {items.length === 0 && (
                <ListItem>
                  <Typography textAlign='center' color='text.secondary' width="100%">
                    Tidak ada data barcode
                  </Typography>
                </ListItem>
              )}
              {items.map((item) => (
                <ListItem key={item.id} divider>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Typography sx={{ fontWeight: 600 }}>{item.barcode}</Typography>
                        {getStatusChip(item)}
                      </Box>
                    }
                    secondary={
                      <>
                        {item.model && <span>{item.model} </span>}
                        {item.note && <span>({item.note})</span>}
                      </>
                    }
                  />
                  <ListItemSecondaryAction>
                    <IconButton
                      color={item.isMissing ? 'default' : 'success'}
                      onClick={() => toggleMissing(item.id, false)}
                      title="Tandai sebagai Ada"
                      size="small"
                    >
                      <CheckCircle />
                    </IconButton>
                    <IconButton
                      color={item.isMissing ? 'error' : 'default'}
                      onClick={() => toggleMissing(item.id, true)}
                      title="Tandai sebagai Hilang"
                      size="small"
                    >
                      <Cancel />
                    </IconButton>
                  </ListItemSecondaryAction>
                </ListItem>
              ))}
            </List>
          )}
        </Box>

        {/* Tombol simpan */}
        <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
          <Button fullWidth variant='outlined' onClick={onClose} disabled={updating}>
            Batal
          </Button>
          <Button fullWidth variant='contained' color='primary' onClick={saveChanges} disabled={updating}>
            {updating ? <CircularProgress size={18} /> : 'Simpan'}
          </Button>
        </Box>
      </Box>
    </Drawer>
  )
}