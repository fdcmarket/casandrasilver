'use client'

import { useState, useRef, useEffect } from 'react'
import {
  Card,
  CardContent,
  Typography,
  Grid,
  Autocomplete,
  TextField,
  CircularProgress,
  Box,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Alert
} from '@mui/material'
import { QrCodeScanner, Close } from '@mui/icons-material'
import { Html5QrcodeScanner } from 'html5-qrcode'

// Komponen QR Scanner Button
export const QRScannerButton = ({ onScanResult }: { onScanResult: (result: string) => void }) => {
  const [open, setOpen] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [scanMessage, setScanMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  
  const scannerRef = useRef<Html5QrcodeScanner | null>(null)
  const scannerContainerRef = useRef<HTMLDivElement>(null)

  // Start QR Scanner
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
      const qrReaderElement = document.getElementById('qr-reader-sale')
      if (!qrReaderElement) {
        throw new Error('Scanner container not found')
      }

      // Kosongkan elemen scanner sebelumnya
      qrReaderElement.innerHTML = ''

      scannerRef.current = new Html5QrcodeScanner(
        'qr-reader-sale',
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

  // Stop QR Scanner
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

  // Handle scan result
  const handleScanResult = (barcode: string) => {
    // Tampilkan pesan sukses
    setScanMessage({
      type: 'success',
      text: `✓ Berhasil memindai: ${barcode}`
    })
    
    // Kirim hasil scan ke parent component
    onScanResult(barcode)
    
    // Hapus pesan setelah 2 detik
    setTimeout(() => setScanMessage(null), 2000)
  }

  // Toggle scanner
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

  const handleOpen = () => {
    setOpen(true)
  }

  const handleClose = () => {
    stopScanner()
    setOpen(false)
    setScanMessage(null)
    setCameraError(null)
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(console.error)
      }
    }
  }, [])

  return (
    <>
      <Button
        variant="outlined"
        startIcon={<QrCodeScanner />}
        onClick={handleOpen}
        sx={{ height: '56px' }}
      >
        Scan QR
      </Button>

      <Dialog 
        open={open} 
        onClose={handleClose}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Typography variant="h6">Scan Barcode Produk</Typography>
            <IconButton onClick={handleClose}>
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        
        <DialogContent>
          <Box sx={{ textAlign: 'center', p: 1 }}>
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
                    id="qr-reader-sale" 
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
                      Arahkan kamera ke barcode produk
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

            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              Scan barcode produk untuk menambahkan ke keranjang secara otomatis
            </Typography>
          </Box>
        </DialogContent>
        
        <DialogActions>
          <Button onClick={handleClose}>
            Tutup
          </Button>
          <Button 
            onClick={handleToggleScan}
            variant="contained"
            color={scanning ? "secondary" : "primary"}
          >
            {scanning ? 'Stop Scan' : 'Mulai Scan'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}