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

import jsPDF from 'jspdf'
import QRCode from 'qrcode'

// Types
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

type PrinterInfo = {
  name: string
  connection: string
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
  const [availablePrinters, setAvailablePrinters] = useState<PrinterInfo[]>([])
  const [connectionStatus, setConnectionStatus] = useState<'disconnected' | 'connecting' | 'connected'>('disconnected')
  const [snackbar, setSnackbar] = useState({ 
    open: false, 
    message: '', 
    severity: 'success' as 'success' | 'error' | 'info' | 'warning'
  })

  const zebraPrint = {
    getPrinters: async (): Promise<PrinterInfo[]> => {
      return new Promise((resolve, reject) => {
        if (!window.BrowserPrint) {
          reject(new Error("BrowserPrint belum dimuat"))
          return
        }
        window.BrowserPrint.getLocalDevices(
          (printers) => {
            const printerList = printers.map(p => ({
              name: p.name,
              connection: p.connection
            }))
            resolve(printerList)
          },
          (error) => {
            reject(error)
          },
          'printer'
        )
      })
    },
  
    setPrinter: async (printerName: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (!window.BrowserPrint) {
          reject(new Error("BrowserPrint belum dimuat"))
          return
        }
  
        window.BrowserPrint.getLocalDevices((printers) => {
          const printer = printers.find(p => p.name === printerName)
          if (!printer) {
            reject(new Error(`Printer ${printerName} tidak ditemukan`))
            return
          }
  
          // Simpan printer ke global agar bisa dipakai nanti
          window.selectedPrinter = printer
          console.log(`✅ Printer aktif: ${printer.name}`)
          resolve()
        }, reject, 'printer')
      })
    },
  
    print: async (zpl: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        if (!window.BrowserPrint) {
          reject(new Error("BrowserPrint belum dimuat"))
          return
        }
  
        // Ambil printer aktif dari global
        const printer = window.selectedPrinter
        if (!printer) {
          reject(new Error("Belum ada printer yang dipilih"))
          return
        }
  
        console.log(`🖨️ Mengirim ZPL ke ${printer.name} ...`)
        printer.send(zpl, () => {
          console.log("✅ Print berhasil dikirim ke printer")
          resolve()
        }, (err) => {
          console.error("❌ Gagal kirim ke printer:", err)
          reject(err)
        })
      })
    }
  }
  

  useEffect(() => {
    // Load BrowserPrint JS dari public/zebra
    const script = document.createElement('script')
    script.src = '/zebra/BrowserPrint-3.1.250.min.js'
    script.async = true
    script.onload = () => console.log('BrowserPrint loaded')
    script.onerror = () => console.error('Gagal load BrowserPrint')
    document.body.appendChild(script)
  
    return () => {
      document.body.removeChild(script)
    }
  }, [])

  useEffect(() => {
    // Load BrowserPrint JS dari public/zebra
    const script = document.createElement('script')
    script.src = '/zebra/BrowserPrint-Zebra-1.1.250.min.js'
    script.async = true
    script.onload = () => console.log('BrowserPrint loaded')
    script.onerror = () => console.error('Gagal load BrowserPrint')
    document.body.appendChild(script)
  
    return () => {
      document.body.removeChild(script)
    }
  }, [])

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(`/api/apps/casandra/stock-inbound/${params.id}/detail`)
        const json = await res.json()
        if (json.success) setData(json.data)
      } catch (err) {
        console.error(err)
        setSnackbar({
          open: true,
          message: 'Gagal memuat data',
          severity: 'error'
        })
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [params.id])

  // Check if Zebra Browser Print is available
  const isZebraPrintAvailable = (): boolean => {
    return true // Selalu return true untuk mock
  }

  // Connect to printer
  const connectToPrinter = async (printerName?: string): Promise<boolean> => {
    try {
      setConnectionStatus('connecting')
      
      // Get available printers jika belum ada
      if (availablePrinters.length === 0) {
        await discoverPrinters()
      }

      // Select printer (use provided name or first available)
      const printerToUse = printerName || (availablePrinters[0]?.name || '')
      if (!printerToUse) {
        setSnackbar({
          open: true,
          message: 'Tidak ada printer yang tersedia',
          severity: 'error'
        })
        setConnectionStatus('disconnected')
        return false
      }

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
        message: 'Gagal terkoneksi ke printer',
        severity: 'error'
      })
      return false
    }
  }

  // Discover available printers
  const discoverPrinters = async () => {
    try {
      setPrinting(true)
      const printers = await zebraPrint.getPrinters()
      setAvailablePrinters(printers)
      
      if (printers.length > 0) {
        setSelectedPrinter(printers[0].name)
        setSnackbar({
          open: true,
          message: `Ditemukan ${printers.length} printer`,
          severity: 'success'
        })
      } else {
        setSnackbar({
          open: true,
          message: 'Tidak ada printer yang terdeteksi',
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

  const generateJewelryLabels = async (inboundId) => {
    const res = await fetch(
      `/api/apps/casandra/stock-inbound/${inboundId}/detail`
    );
    const json = await res.json();
  
    if (!json.success || !json.data?.details?.length) {
      throw new Error("Data tidak ditemukan");
    }
  
    const details = json.data.details;
  
    const doc = new jsPDF({
      orientation: "landscape",
      unit: "mm",
      format: [80, 24],   // sesuai YUPO label
    });
  
    // ---- PARAMETER MENYERUPAI ZPL ----
    const qrSize = 10;        // QR mirip ukuran ^BQN,4,3
    const fontBig = 4;        // CF0,15
    const fontMid = 4;        // CF0,16
    const fontSmall = 5;      // CF0,14
  
    // Fungsi menggambar 1 sisi label
    const makeLabelSide = async (data, offsetX) => {
      if (!data) return;
  
      const qrDataUrl = await QRCode.toDataURL("QA," + data.barcode, {
        width: 200,
        margin: 0
      });
  
      // QR EXACT mirip ^FO10,0
      doc.addImage(qrDataUrl, "PNG", offsetX + 2, 2, qrSize, qrSize);
  
      // STOCK CODE — posisi mirip ^FO90,20
      doc.setFont("helvetica", "bold");
      doc.setFontSize(fontBig);
      doc.text(data.itemCode || "-", offsetX + 14, 6);
  
      // HARGA — posisi mirip FO90,45
      doc.setFont("helvetica", "normal");
      doc.setFontSize(fontBig);
      doc.text(`Rp${Number(data.price).toLocaleString("id-ID")}`, offsetX + 14, 10);
  
      // BRT — posisi mirip FO10,120
      doc.setFontSize(fontMid);
      doc.text(`Brt:${data.weight}g`, offsetX + 2, 18);
  
      // BARCODE + TIPE — posisi mirip FO10,140
      doc.setFontSize(fontSmall);
      doc.text(`${data.barcode} - ${data.code}`, offsetX + 2, 21);
    };
  
    // ---- LOOP LABEL ----
    for (let i = 0; i < details.length; i++) {
      const d = details[i];
      const data = {
        itemCode: d.stockItem?.code || "-",
        barcode: d.barcode,
        weight: d.weight,
        price: d.price,
        code: json.data.itemInputType?.code || "-",
      };
  
      // SISI KIRI
      await makeLabelSide(data, 0);
  
      // AMBIL ITEM BERIKUTNYA UNTUK SISI KANAN
      i++;
      const d2 = details[i];
      const data2 = d2
        ? {
            itemCode: d2.stockItem?.code || "-",
            barcode: d2.barcode,
            weight: d2.weight,
            price: d2.price,
            code: json.data.itemInputType?.code || "-",
          }
        : null;
  
      // SISI KANAN — offset mirip 470/639 * 80mm → ≈ 59mm (dipakai 56 agar fit)
      await makeLabelSide(data2, 56);
  
      // GARIS PEMBATAS seperti area kosong 32mm di tengah
      doc.setDrawColor(180);
      doc.setLineWidth(0.2);
      doc.line(24, 0, 24, 24);
      doc.line(56, 0, 56, 24);
  
      if (i + 1 < details.length) {
        doc.addPage([80, 24], "landscape");
      }
    }
  
    doc.save(`${json.data.code}-yupo-label-folded.pdf`);
  };
  
  
  const generateZPL = (detail: StockInboundDetail): string => {
    const berat = detail.weight || detail.stockItem.berat || '0'
    const itemCode = detail.stockItem.code || '-'
    const barcode = detail.barcode || 'NOCODE'
    const jenis = data?.itemInputType?.code || '-'
    const harga = `Rp${Number(detail.price || 0).toLocaleString('id-ID')}`
  
    // fungsi untuk render satu sisi label
    const sideLabel = (offsetX: number) => `
  ^FO${offsetX + 10},0^BQN,4,3^FDQA,${barcode}^FS
  ^CF0,15
  ^FO${offsetX + 90},20^FD${itemCode}^FS
  ^CF0,15
  ^FO${offsetX + 90},45^FD${harga}^FS
  ^CF0,16
  ^FO${offsetX + 10},120^FDBrt:${berat}g^FS
  ^CF0,14
  ^FO${offsetX + 10},140^FD${barcode} - ${jenis}^FS
  `
  
    const zpl = `^XA
  ^PW639     
  ^LL250
  ^LS0
  ^MD0
  ^PR6,3
  ^LH0,0
  
  ${sideLabel(0)}     
  ${sideLabel(460)} 
  ^XZ`
  
    return zpl
  }
  
  
  



// === Print dengan Zebra Browser Print (mengikuti generateZPL di atas) ===
const printWithZebra = async () => {
  if (!data) {
    setSnackbar({
      open: true,
      message: 'Data belum dimuat',
      severity: 'error'
    })
    return
  }

  // Pastikan printer sudah terkoneksi
  if (connectionStatus !== 'connected') {
    const connected = await connectToPrinter(selectedPrinter)
    if (!connected) return
  }

  setPrinting(true)
  try {
    const detailsToPrint = detailId
      ? data.details.filter(d => d.id === detailId)
      : data.details

    let successCount = 0
    const totalLabels = Math.ceil(detailsToPrint.length / 2) * copies

    // Print berpasangan, tiap label berisi dua item (kiri & kanan)
    for (let i = 0; i < detailsToPrint.length; i += 2) {
      const d1 = detailsToPrint[i]
      const d2 = detailsToPrint[i + 1]

      // Sisi kiri
      const zpl1 = generateZPL(d1)

      // Jika ada sisi kanan, gabungkan jadi satu layout (dua item di satu label)
      let combinedZPL = zpl1
      if (d2) {
        const zpl2 = generateZPL(d2)
        // ambil isi tengahnya tanpa header/footer ^XA/^XZ
        const inner = zpl2.replace(/^([\s\S]*?\^LS0)/, '').replace(/\^XZ[\s\S]*$/, '')
        combinedZPL = zpl1.replace(/\^XZ$/, '') + inner + '^XZ'
      }

      for (let j = 0; j < copies; j++) {
        try {
          await zebraPrint.print(combinedZPL)
          successCount++
          await new Promise(r => setTimeout(r, 200))
        } catch (err) {
          console.error(`Error printing copy ${j + 1}`, err)
        }
      }

      await new Promise(r => setTimeout(r, 300))
    }

    setSnackbar({
      open: true,
      message: `Berhasil print ${successCount} dari ${totalLabels} label`,
      severity: successCount === totalLabels ? 'success' : 'warning'
    })
    setPrintDialogOpen(false)
  } catch (error) {
    console.error('Error printing:', error)
    setSnackbar({
      open: true,
      message: 'Gagal print ke printer',
      severity: 'error'
    })
  } finally {
    setPrinting(false)
  }
}


  
  // Test print single label
  const testPrint = async () => {
    if (!data || data.details.length === 0) return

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
              Inisialisasi Print System
            </Typography>
            <Card variant="outlined" sx={{ mb: 2 }}>
              <CardContent>
                <Typography variant="body2">
                  Status: <strong>TERINISIALISASI</strong>
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  System print siap digunakan.
                </Typography>
              </CardContent>
            </Card>
          </Box>
        )
      
      case 1:
        return (
          <Box>
            <Typography variant="h6" gutterBottom>
              Pilih Printer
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
          Label: YUPO 80mm x 24mm
        </Typography>
        <Typography variant="body2" color="textSecondary" gutterBottom>
          Total Label: {detailsToPrint.length} item | Status: {connectionStatus}
        </Typography>
        
        <Box mt={2} display="flex" gap={2} alignItems="center" flexWrap="wrap">
          <Button 
            variant="contained" 
            onClick={() => setPrintDialogOpen(true)}
            disabled={printing}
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

          <Button 
            variant="outlined" 
            color="secondary"
            onClick={generateJewelryLabels.bind(null, params.id)}
            disabled={printing}
          >
            Generate PDF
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
        <DialogTitle>Print Label</DialogTitle>
        <DialogContent>
          <Typography variant="body1" paragraph>
            Akan print <strong>{detailsToPrint.length * copies}</strong> label
          </Typography>
          <FormControl fullWidth sx={{ mt: 2 }}>
            <InputLabel>Jumlah Copy per Label</InputLabel>
            <Select
              value={copies}
              label="Jumlah Copy per Label"
              onChange={(e) => setCopies(Number(e.target.value))}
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
          <Typography variant="h6">Setup Printer</Typography>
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