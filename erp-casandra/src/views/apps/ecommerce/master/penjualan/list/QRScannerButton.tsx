'use client'

import { useState, useRef, useEffect } from 'react'
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Box,
  Typography,
  Alert,
  CircularProgress,
  useTheme,
  useMediaQuery
} from '@mui/material'
import { Close, QrCodeScanner } from '@mui/icons-material'
import { Html5QrcodeScanner } from 'html5-qrcode'

interface QRScannerButtonProps {
  onScanResult: (barcode: string) => void
}

export function QRScannerButton({ onScanResult }: QRScannerButtonProps) {
  const [open, setOpen] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [scanMessage, setScanMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  
  const scannerRef = useRef<Html5QrcodeScanner | null>(null)
  const scannerContainerRef = useRef<HTMLDivElement>(null)

  // Hook untuk detect screen size
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const isPortrait = useMediaQuery('(orientation: portrait)')

  // Calculate dimensions based on screen orientation
  const getScannerDimensions = () => {
    if (isMobile && isPortrait) {
      return {
        containerHeight: '60vh',
        qrboxWidth: 250,
        qrboxHeight: 250
      }
    }
    return {
      containerHeight: '400px',
      qrboxWidth: 300,
      qrboxHeight: 300
    }
  }

  const dimensions = getScannerDimensions()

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
      const qrReaderElement = document.getElementById('qr-scanner-fullscreen')
      if (!qrReaderElement) {
        throw new Error('Scanner container not found')
      }

      // Kosongkan elemen scanner sebelumnya
      qrReaderElement.innerHTML = ''

      scannerRef.current = new Html5QrcodeScanner(
        'qr-scanner-fullscreen',
        {
          qrbox: {
            width: dimensions.qrboxWidth,
            height: dimensions.qrboxHeight,
          },
          fps: 5,
          aspectRatio: isPortrait ? 4/3 : 1.0, // Adjust aspect ratio for portrait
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
      text: `✓ ${barcode} - Berhasil di-scan`
    })
    
    // Panggil callback dengan hasil scan
    onScanResult(barcode)
    
    // Tutup dialog setelah 1.5 detik
    setTimeout(() => {
      setOpen(false)
      setScanMessage(null)
    }, 1500)
  }

  // Handle open/close dialog
  const handleOpen = () => {
    setOpen(true)
    // Beri waktu untuk dialog terbuka sebelum memulai scanner
    setTimeout(() => {
      startScanner()
    }, 300)
  }

  const handleClose = async () => {
    await stopScanner()
    setOpen(false)
    setScanMessage(null)
    setCameraError(null)
  }

  // Restart scanner when orientation changes
  useEffect(() => {
    if (open && scanning) {
      const restartScanner = async () => {
        await stopScanner()
        setTimeout(() => {
          startScanner()
        }, 500)
      }
      restartScanner()
    }
  }, [isPortrait])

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
        Scan Barcode
      </Button>

      <Dialog 
        open={open} 
        onClose={handleClose}
        maxWidth="md"
        fullWidth
        fullScreen={isMobile} // Fullscreen di mobile
        sx={{
          '& .MuiDialog-paper': {
            margin: isMobile ? 0 : '32px',
            width: isMobile ? '100%' : 'auto',
            height: isMobile ? '100%' : 'auto',
            maxHeight: isMobile ? '100%' : '90vh',
          }
        }}
      >
        <DialogTitle sx={{ 
          py: 2,
          borderBottom: isMobile ? '1px solid #eee' : 'none'
        }}>
          <Box display="flex" alignItems="center" justifyContent="space-between">
            <Typography variant={isMobile ? "h5" : "h6"}>
              Scan Barcode Produk
            </Typography>
            <IconButton 
              onClick={handleClose}
              size={isMobile ? "large" : "medium"}
            >
              <Close />
            </IconButton>
          </Box>
        </DialogTitle>
        
        <DialogContent sx={{ 
          p: isMobile ? 2 : 3,
          display: 'flex',
          flexDirection: 'column',
          flex: 1
        }}>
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
          <Box sx={{ 
            position: 'relative', 
            mb: 2,
            flex: 1,
            display: 'flex',
            flexDirection: 'column'
          }}>
            {cameraError ? (
              <Box 
                sx={{ 
                  height: dimensions.containerHeight,
                  display: 'flex', 
                  flexDirection: 'column',
                  alignItems: 'center', 
                  justifyContent: 'center',
                  bgcolor: 'grey.100',
                  borderRadius: 1,
                  p: 2,
                  textAlign: 'center',
                  flex: 1
                }}
              >
                <Typography color="error" variant="body2" gutterBottom>
                  {cameraError}
                </Typography>
                <Button 
                  variant="outlined" 
                  size="small" 
                  onClick={startScanner}
                  sx={{ mt: 1 }}
                >
                  Coba Lagi
                </Button>
              </Box>
            ) : (
              <Box 
                sx={{ 
                  height: dimensions.containerHeight,
                  overflow: 'hidden', 
                  borderRadius: isMobile ? 0 : 1,
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  bgcolor: 'black',
                  position: 'relative',
                  flex: 1
                }}
              >
                {/* Container untuk scanner - HARUS ada */}
                <div 
                  id="qr-scanner-fullscreen" 
                  ref={scannerContainerRef}
                  style={{ 
                    width: '100%', 
                    height: '100%',
                    minHeight: dimensions.containerHeight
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
                  <Typography variant="body2">
                    Arahkan kamera ke barcode/QR code
                    {isPortrait && " (Mode Portrait)"}
                  </Typography>
                </Box>

                {/* Scanning box overlay */}
                <Box
                  sx={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: dimensions.qrboxWidth,
                    height: dimensions.qrboxHeight,
                    border: '2px solid #00ff00',
                    borderRadius: 2,
                    pointerEvents: 'none',
                    zIndex: 5
                  }}
                />

                {/* Loading indicator */}
                {!scanning && !cameraError && (
                  <Box
                    sx={{
                      position: 'absolute',
                      top: '50%',
                      left: '50%',
                      transform: 'translate(-50%, -50%)',
                      zIndex: 5,
                      textAlign: 'center'
                    }}
                  >
                    <CircularProgress sx={{ color: 'white' }} />
                    <Typography variant="body2" sx={{ color: 'white', mt: 1 }}>
                      Memuat kamera...
                    </Typography>
                  </Box>
                )}
              </Box>
            )}
          </Box>

          {/* Tombol aksi */}
          <Box sx={{ 
            display: 'flex', 
            gap: 1, 
            justifyContent: 'center',
            flexWrap: isMobile ? 'wrap' : 'nowrap'
          }}>
            <Button
              variant="contained"
              color="secondary"
              onClick={startScanner}
              disabled={scanning}
              startIcon={<QrCodeScanner />}
              size={isMobile ? "medium" : "large"}
              fullWidth={isMobile}
            >
              Mulai Scan Ulang
            </Button>
            <Button
              variant="outlined"
              onClick={handleClose}
              size={isMobile ? "medium" : "large"}
              fullWidth={isMobile}
            >
              Tutup
            </Button>
          </Box>

          {/* Tips untuk portrait mode */}
          {isPortrait && isMobile && (
            <Box sx={{ mt: 2, textAlign: 'center' }}>
              <Typography variant="caption" color="text.secondary">
                💡 Tips: Pegang perangkat secara vertical dan pastikan barcode dalam kotak hijau
              </Typography>
            </Box>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}