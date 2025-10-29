'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { 
  Box, 
  Typography, 
  Button, 
  CircularProgress, 
  Snackbar, 
  Alert,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Stepper,
  Step,
  StepLabel,
  Card,
  CardContent
} from '@mui/material'

// Import zebra-browser-print-wrapper-global
import ZebraBrowserPrintWrapper from 'zebra-browser-print-wrapper-global'

type StockInboundDetail = {
  id: string
  barcode: string | null
  weight: string
  stockItem: {
    id: string
    code: string
    berat: string
    item_type_id: string
    kadar_id: string
  }
}

type StockInboundData = {
  id: string
  code: string
  itemInputType: {
    code: string
    name: string
  }
  details: StockInboundDetail[]
}

export default function PrintQRCodePage({ params }: { params: { id: string } }) {
  const searchParams = useSearchParams()
  const detailId = searchParams.get('detailId')
  const [data, setData] = useState<StockInboundData | null>(null)
  const [loading, setLoading] = useState(true)
  const [printing, setPrinting] = useState(false)
  const [printDialogOpen, setPrintDialogOpen] = useState(false)
  const [setupDialogOpen, setSetupDialogOpen] = useState(false)
  const [activeStep, setActiveStep] = useState(0)
  const [copies, setCopies] = useState(1)
  const [selectedPrinter, setSelectedPrinter] = useState('')
  const [availablePrinters, setAvailablePrinters] = useState<Array<{name: string, connection: string}>>([])
  const [zebraPrint, setZebraPrint] = useState<ZebraBrowserPrintWrapper | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected')
  const [snackbar, setSnackbar] = useState({ 
    open: false, 
    message: '', 
    severity: 'success' as 'success' | 'error' | 'info' | 'warning'
  })

  // Initialize Zebra Browser Print
  useEffect(() => {
    const initializeZebraPrint = async () => {
      try {
        // Create instance dengan konfigurasi
        const zebra = new ZebraBrowserPrintWrapper({
          // Optional: tambahkan konfigurasi jika diperlukan
          // defaultPrinter: 'ZDesigner GC420t',
          // autoConnect: true
        })
        
        setZebraPrint(zebra)
        console.log('Zebra Browser Print initialized')
      } catch (error) {
        console.error('Failed to initialize Zebra Browser Print:', error)
        setSnackbar({
          open: true,
          message: 'Gagal menginisialisasi Zebra Browser Print',
          severity: 'error'
        })
      }
    }

    initializeZebraPrint()
  }, [])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`/api/apps/casandra/stock-inbound/${params.id}/detail`)
        const json = await res.json()
        if (json.success) setData(json.data)
      } catch (err) {
        console.error(err)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [params.id])

  // Check if Zebra Browser Print is available
  const isZebraPrintAvailable = (): boolean => {
    return zebraPrint !== null
  }

  // Connect to printer
  const connectToPrinter = async (printerName?: string) => {
    if (!zebraPrint) {
      setSnackbar({
        open: true,
        message: 'Zebra Browser Print belum diinisialisasi',
        severity: 'error'
      })
      return false
    }

    try {
      setConnectionStatus('connecting')
      
      // Get available printers
      const printers = await zebraPrint.getPrinters()
      setAvailablePrinters(printers)
      
      if (printers.length === 0) {
        setSnackbar({
          open: true,
          message: 'Tidak ada printer Zebra yang terdeteksi',
          severity: 'warning'
        })
        setConnectionStatus('disconnected')
        return false
      }

      // Select printer (use provided name or first available)
      const printerToUse = printerName || printers[0].name
      setSelectedPrinter(printerToUse)

      // Connect to selected printer
      await zebraPrint.setPrinter(printerToUse)
      
      setConnectionStatus('connected')
      setSnackbar({
        open: true,
        message: `Berhasil terkoneksi ke printer: ${printerToUse}`,
        severity: 'success'
      })
      
      return true
    } catch (error) {
      console.error('Error connecting to printer:', error)
      setConnectionStatus('disconnected')
      setSnackbar({
        open: true,
        message: 'Gagal terkoneksi ke printer Zebra',
        severity: 'error'
      })
      return false
    }
  }

  // Discover available printers
  const discoverPrinters = async () => {
    if (!zebraPrint) {
      setSnackbar({
        open: true,
        message: 'Zebra Browser Print belum diinisialisasi',
        severity: 'error'
      })
      return
    }

    try {
      setPrinting(true)
      const printers = await zebraPrint.getPrinters()
      setAvailablePrinters(printers)
      
      if (printers.length > 0) {
        setSelectedPrinter(printers[0].name)
        setSnackbar({
          open: true,
          message: `Ditemukan ${printers.length} printer Zebra`,
          severity: 'success'
        })
      } else {
        setSnackbar({
          open: true,
          message: 'Tidak ada printer Zebra yang terdeteksi',
          severity: 'warning'
        })
      }
    } catch (error) {
      console.error('Error discovering printers:', error)
      setSnackbar({
        open: true,
        message: 'Gagal mendeteksi printer',
        severity: 'error'
      })
    } finally {
      setPrinting(false)
    }
  }

  // Generate ZPL code untuk QR Code label
  const generateZPL = (detail: StockInboundDetail): string => {
    const isCucian = data?.itemInputType.code.toUpperCase() === 'CC'
    const berat = detail.weight || detail.stockItem.berat || '0'
    const itemCode = detail.stockItem.code
    const barcode = detail.barcode || 'NOCODE'

    // Zebra ZPL code untuk label 80mm x 24mm dengan QR Code
    const zpl = `^XA
^PW800
^LL240
^LS0
^CF0,20

// QR Code
^FO30,30^BQN,2,6^FDQA,${barcode}^FS

// Barcode number
^FO30,180^A0N,15,15^FD${barcode}^FS

// Item Information
^FO350,30^A0N,20,20^FD${itemCode}^FS
^FO350,60^A0N,15,15^FD${berat} gram^FS
${isCucian ? '^FO350,90^A0N,15,15^FDBS^FS' : ''}
^FO350,${isCucian ? 120 : 90}^A0N,12,12^FD${data?.itemInputType.name || ''}^FS

^XZ`

    return zpl
  }

  // Print menggunakan Zebra Browser Print
  const printWithZebra = async () => {
    if (!data || !zebraPrint) {
      setSnackbar({
        open: true,
        message: 'Zebra Browser Print belum siap',
        severity: 'error'
      })
      return
    }

    // Pastikan terkoneksi ke printer
    if (connectionStatus !== 'connected') {
      const connected = await connectToPrinter(selectedPrinter)
      if (!connected) {
        setSnackbar({
          open: true,
          message: 'Tidak terkoneksi ke printer',
          severity: 'error'
        })
        return
      }
    }

    setPrinting(true)
    try {
      const detailsToPrint = detailId
        ? data.details.filter((d) => d.id === detailId)
        : data.details

      let successCount = 0
      const totalLabels = detailsToPrint.length * copies

      // Print semua label dengan copies
      for (const detail of detailsToPrint) {
        const zpl = generateZPL(detail)
        
        for (let i = 0; i < copies; i++) {
          try {
            await zebraPrint.print(zpl)
            successCount++
            
            // Delay kecil antara print
            if (i < copies - 1) {
              await new Promise(resolve => setTimeout(resolve, 300))
            }
          } catch (error) {
            console.error(`Error printing copy ${i + 1} for ${detail.stockItem.code}:`, error)
          }
        }
        
        // Delay antara item yang berbeda
        await new Promise(resolve => setTimeout(resolve, 200))
      }

      setSnackbar({
        open: true,
        message: `Berhasil print ${successCount} dari ${totalLabels} label`,
        severity: successCount === totalLabels ? 'success' : 'warning'
      })

      setPrintDialogOpen(false)
    } catch (error) {
      console.error('Error printing with Zebra:', error)
      setSnackbar({
        open: true,
        message: 'Gagal print ke printer Zebra',
        severity: 'error'
      })
    } finally {
      setPrinting(false)
    }
  }

  // Test print single label
  const testPrint = async () => {
    if (!zebraPrint || !data || data.details.length === 0) return

    try {
      setPrinting(true)
      const testDetail = data.details[0]
      const zpl = generateZPL(testDetail)
      
      await zebraPrint.print(zpl)
      
      setSnackbar({
        open: true,
        message: 'Test print berhasil!',
        severity: 'success'
      })
    } catch (error) {
      console.error('Test print failed:', error)
      setSnackbar({
        open: true,
        message: 'Test print gagal',
        severity: 'error'
      })
    } finally {
      setPrinting(false)
    }
  }

  // Download ZPL file sebagai fallback
  const downloadZPLFile = () => {
    if (!data) return

    const detailsToPrint = detailId
      ? data.details.filter((d) => d.id === detailId)
      : data.details

    let zplContent = ''
    
    detailsToPrint.forEach(detail => {
      for (let i = 0; i < copies; i++) {
        zplContent += generateZPL(detail) + '\n'
      }
    })

    const blob = new Blob([zplContent], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `zebra-labels-${data.code}.zpl`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    setSnackbar({
      open: true,
      message: `File ZPL berhasil didownload (${detailsToPrint.length * copies} label)`,
      severity: 'success'
    })
  }

  // Setup wizard steps
  const steps = [
    'Inisialisasi',
    'Koneksi Printer',
    'Test Print'
  ]

  const handleNext = async () => {
    if (activeStep === 0) {
      // Step 1: Initialize and get printers
      await discoverPrinters()
    } else if (activeStep === 1) {
      // Step 2: Connect to selected printer
      const connected = await connectToPrinter(selectedPrinter)
      if (!connected) return
    }
    setActiveStep((prev) => prev + 1)
  }

  const handleBack = () => {
    setActiveStep((prev) => prev - 1)
  }

  const handleSetupComplete = () => {
    setSetupDialogOpen(false)
    setPrintDialogOpen(true)
  }

  const getStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Inisialisasi Zebra Browser Print
            </Typography>
            <Card variant="outlined" sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="body2">
                  Status: <strong>{isZebraPrintAvailable() ? 'TERINISIALISASI' : 'GAGAL'}</strong>
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  Library zebra-browser-print-wrapper-global siap digunakan.
                </Typography>
              </CardContent>
            </Card>
          </Box>
        )
      
      case 1:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Pilih Printer Zebra
            </Typography>
            
            <Button 
              variant="outlined" 
              onClick={discoverPrinters}
              disabled={printing}
              sx={{ mb: 2 }}
            >
              {printing ? <CircularProgress size={20} /> : 'Refresh Printer List'}
            </Button>
            
            {availablePrinters.length > 0 && (
              <FormControl fullWidth sx={{ mt: 2 }}>
                <InputLabel>Pilih Printer</InputLabel>
                <Select
                  value={selectedPrinter}
                  label="Pilih Printer"
                  onChange={(e) => setSelectedPrinter(e.target.value)}
                >
                  {availablePrinters.map((printer, index) => (
                    <MenuItem key={index} value={printer.name}>
                      {printer.name} ({printer.connection})
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            )}
            
            {connectionStatus === 'connected' && (
              <Alert severity="success" sx={{ mt: 2 }}>
                Terkoneksi ke: {selectedPrinter}
              </Alert>
            )}
          </Box>
        )
      
      case 2:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Test Print
            </Typography>
            <Typography variant="body2" paragraph>
              Lakukan test print untuk memastikan printer berfungsi dengan baik.
            </Typography>
            
            <Button 
              variant="contained" 
              onClick={testPrint}
              disabled={printing || connectionStatus !== 'connected'}
              sx={{ mb: 2 }}
            >
              {printing ? <CircularProgress size={20} /> : 'Test Print Label Pertama'}
            </Button>
            
            <Typography variant="body2" color="textSecondary">
              Printer: {selectedPrinter}
            </Typography>
          </Box>
        )
      
      default:
        return null
    }
  }

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height={200}>
        <CircularProgress />
      </Box>
    )
  }

  if (!data) {
    return (
      <Box p={3}>
        <Typography>Data tidak ditemukan</Typography>
      </Box>
    )
  }

  const detailsToPrint = detailId 
    ? data.details.filter(detail => detail.id === detailId)
    : data.details

  return (
    <Box p={3}>
      {/* Header dengan informasi dan controls */}
      <Box mb={3} p={2} bgcolor="grey.100" borderRadius={1}>
        <Typography variant="h6" gutterBottom>
          Print QR Code Labels - {data.code}
        </Typography>
        <Typography variant="body2" color="textSecondary" gutterBottom>
          Library: zebra-browser-print-wrapper-global | Label: YUPO 80mm x 24mm
        </Typography>
        <Typography variant="body2" color="textSecondary" gutterBottom>
          Total Label: {detailsToPrint.length} item | Status: {connectionStatus}
        </Typography>
        
        <Box mt={2} display="flex" gap={2} alignItems="center" flexWrap="wrap">
          <Button 
            variant="contained" 
            onClick={() => setPrintDialogOpen(true)}
            disabled={printing || connectionStatus !== 'connected'}
          >
            {printing ? 'Printing...' : 'Print Semua'}
          </Button>
          
          <Button 
            variant="outlined" 
            onClick={() => setSetupDialogOpen(true)}
          >
            Setup Printer
          </Button>
          
          <Button 
            variant="outlined" 
            onClick={downloadZPLFile}
            disabled={printing}
          >
            Download ZPL File
          </Button>
          
          <Button variant="outlined" onClick={() => window.history.back()}>
            Kembali
          </Button>
        </Box>
      </Box>

      {/* Status Connection */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Status Koneksi Printer
          </Typography>
          <Box display="flex" gap={2} alignItems="center">
            <Box
              sx={{
                width: 12,
                height: 12,
                borderRadius: '50%',
                backgroundColor: 
                  connectionStatus === 'connected' ? 'success.main' :
                  connectionStatus === 'connecting' ? 'warning.main' : 'error.main'
              }}
            />
            <Typography>
              {connectionStatus === 'connected' ? `Terkoneksi ke: ${selectedPrinter}` :
               connectionStatus === 'connecting' ? 'Sedang menghubungkan...' :
               'Tidak terkoneksi'}
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Preview ZPL Code */}
      {detailsToPrint.length > 0 && (
        <Box mb={3}>
          <Typography variant="h6" gutterBottom>
            Preview ZPL Code
          </Typography>
          <Box 
            component="pre" 
            sx={{ 
              p: 2, 
              bgcolor: 'black', 
              color: 'lime', 
              borderRadius: 1,
              fontSize: '10px',
              overflow: 'auto',
              maxHeight: '200px'
            }}
          >
            {generateZPL(detailsToPrint[0])}
          </Box>
        </Box>
      )}

      {/* Dialog Print */}
      <Dialog open={printDialogOpen} onClose={() => setPrintDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Print ke Printer Zebra</DialogTitle>
        <DialogContent>
          <Typography variant="body1" paragraph>
            Akan print <strong>{detailsToPrint.length * copies}</strong> label ke:
          </Typography>
          <Typography variant="body2" color="primary.main" fontWeight="bold">
            {selectedPrinter}
          </Typography>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Jumlah Copy per Label</InputLabel>
            <Select
              value={copies}
              label="Jumlah Copy per Label"
              onChange={(e) => setCopies(e.target.value as number)}
            >
              {[1, 2, 3, 4, 5].map(num => (
                <MenuItem key={num} value={num}>
                  {num} copy
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPrintDialogOpen(false)}>Batal</Button>
          <Button 
            onClick={printWithZebra} 
            variant="contained"
            disabled={printing}
            startIcon={printing ? <CircularProgress size={16} /> : null}
          >
            {printing ? 'Printing...' : 'Print Sekarang'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog Setup Wizard */}
      <Dialog open={setupDialogOpen} onClose={() => setSetupDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          <Typography variant="h6">Setup Printer Zebra</Typography>
        </DialogTitle>
        <DialogContent>
          <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>
          
          {getStepContent(activeStep)}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSetupDialogOpen(false)}>Batal</Button>
          <Box flex="1" />
          <Button disabled={activeStep === 0} onClick={handleBack}>
            Kembali
          </Button>
          {activeStep === steps.length - 1 ? (
            <Button variant="contained" onClick={handleSetupComplete}>
              Selesai
            </Button>
          ) : (
            <Button 
              variant="contained" 
              onClick={handleNext}
              disabled={
                (activeStep === 1 && availablePrinters.length === 0) ||
                (activeStep === 2 && connectionStatus !== 'connected')
              }
            >
              Lanjut
            </Button>
          )}
        </DialogActions>
      </Dialog>

      {/* Snackbar untuk notifikasi */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          severity={snackbar.severity} 
          onClose={() => setSnackbar({ ...snackbar, open: false })}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  )
}
