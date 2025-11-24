'use client'

import { useState, useRef } from 'react'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogActions,
  Box,
  Typography,
  Button,
  CircularProgress,
  Alert,
  Card,
  CardContent
} from '@mui/material'

interface ImportExcelProps {
  open: boolean
  onClose: () => void
  onSuccess?: () => void
  module: string
}

export default function ImportExcel({ open, onClose, onSuccess, module }: ImportExcelProps) {
  const [file, setFile] = useState<File | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const [importResult, setImportResult] = useState<any>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (selectedFile) {
      setFile(selectedFile)
      setImportResult(null)
    }
  }

  const handleImport = async () => {
    if (!file) return
  
    setIsImporting(true)
    setImportResult(null)
  
    try {
      const formData = new FormData()
      formData.append('file', file)
      
      // Jika module membutuhkan user ID, tambahkan ke formData
      if (config.requiresUserId) {
        // Anda perlu mendapatkan user ID dari session/auth context
        const userId = await getCurrentUserId() // Implement this function based on your auth system
        if (userId) {
          formData.append('userId', userId)
        } else {
          throw new Error('User ID tidak ditemukan. Silakan login ulang.')
        }
      }
  
      // Tentukan endpoint berdasarkan module
      const endpoint = getEndpoint(module)
      const response = await fetch(endpoint, {
        method: 'POST',
        body: formData,
      })
  
      const result = await response.json()
      setImportResult(result)
  
      if (result.success) {
        onSuccess?.()
      }
    } catch (error) {
      console.error('Import error:', error)
      setImportResult({
        success: false,
        error: error instanceof Error ? error.message : 'Terjadi kesalahan saat mengimport data'
      })
    } finally {
      setIsImporting(false)
    }
  }
  
  // Fungsi helper untuk get endpoint
// Fungsi helper untuk get endpoint
// Fungsi helper untuk get endpoint
const getEndpoint = (module: string) => {
  switch (module) {
    case 'customer':
      return '/api/apps/casandra/import/customers'
    case 'user':
      return '/api/apps/casandra/import/users'
    case 'stock-item':
      return '/api/apps/casandra/import/stock-items'
    case 'stock-inbound':
      return '/api/apps/casandra/import/stock-inbound'
    case 'stock-inbound-detail':
      return '/api/apps/casandra/import/stock-inbound-details'
    case 'sales':
      return '/api/apps/casandra/import/sales'
    default:
      return `/api/apps/casandra/import/${module}`
  }
}


  const getModuleConfig = () => {
    switch (module) {
      case 'customer':
        return {
          title: 'Customer',
          instructions: {
            required: ['Username', 'No_telpon'],
            optional: ['Email', 'Tgl_lahir', 'status', 'No_member'],
            notes: ['Status: U = UMUM, jika ada No_member = MEMBER']
          },
          templateUrl: '/templates/import-customer-template.xlsx'
        }
      case 'user':
        return {
          title: 'User',
          instructions: {
            required: ['Username'],
            optional: ['Password', 'status', 'aktif'],
            notes: [
              'Password: Kosongkan untuk menggunakan password default "password"',
              'Status: Nama role (Admin, User, dll)',
              'Aktif: Y/Yes untuk aktif, lainnya untuk non-aktif'
            ]
          },
          templateUrl: '/templates/import-user-template.xlsx'
        }
      case 'stock-item':
        return {
          title: 'Stock Item',
          instructions: {
            required: ['Kode', 'Kode Jenis', 'Kode Kadar', 'Berat'],
            optional: ['Stok', 'Opname', 'cek_OP'],
            notes: [
              'Kode Jenis: Harus sesuai dengan kode di Master Item Type',
              'Kode Kadar: Harus sesuai dengan kode di Master Kadar',
              'Berat: Harus angka positif (gunakan titik untuk desimal)'
            ]
          },
          templateUrl: '/templates/import-stock-item-template.xlsx',
          requiresUserId: true
        }
      case 'stock-inbound':
        return {
          title: 'Stock Inbound',
          instructions: {
            required: ['No Faktur', 'Tanggal', 'ID Operator', 'Keterangan'],
            optional: ['id_konsumen'],
            notes: [
              'Tanggal: Format DD/MM/YYYY atau format Excel',
              'ID Operator: user_no dari tabel Users (contoh: OP01, OP02)',
              'Keterangan: Nama dari Master Item Input Type (akan dicari lowercase)',
              'id_konsumen: Nama supplier (opsional)'
            ]
          },
          templateUrl: '/templates/import-stock-inbound-template.xlsx',
          requiresUserId: false
        }
        case 'stock-inbound-detail':
          return {
            title: 'Stock Inbound Detail',
            instructions: {
              required: ['Barcode', 'No Faktur', 'Kode Barang'],
              optional: ['Harga Jual', 'Ongkos', 'banyak', 'Cek', 'Terjual', 'ket', 'model'],
              notes: [
                'No Faktur: Akan digenerate menjadi TPJ + 6 digit (contoh: 1 → TPJ000001)',
                'Kode Barang: Harus sesuai dengan kode di Stock Item',
                'Harga Jual & Ongkos: Format currency "Rp40.000"',
                'Cek & Terjual: TRUE/FALSE atau 1/0',
                'Barcode: Harus unique'
              ]
            },
            templateUrl: '/templates/import-stock-inbound-detail-template.xlsx',
            requiresUserId: true
          }
      case 'sales':
        return {
          title: 'Sales Header',
          instructions: {
            required: ['No Faktur', 'Tanggal', 'ID Operator'],
            optional: ['id_konsumen'],
            notes: [
              'ID Operator: user_no dari tabel Users (contoh: OP01, OP02)',
              'id_konsumen: no_member dari tabel Customers (opsional)',
              'Tanggal: Format MM/DD/YY HH:MM atau MM/DD/YY'
            ]
          },
          templateUrl: '/templates/import-sales-template.xlsx',
          requiresUserId: false
        }
      default:
        return {
          title: module,
          instructions: {
            required: [],
            optional: [],
            notes: []
          },
          templateUrl: '',
          requiresUserId: false
        }
    }
  }

  const handleClose = () => {
    setFile(null)
    setImportResult(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    onClose()
  }

  const config = getModuleConfig()

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        Import {config.title} dari Excel
      </DialogTitle>

      <DialogContent>
        <Card variant="outlined" sx={{ mb: 3, mt: 2 }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>
              Petunjuk Import {config.title}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Format file Excel yang didukung:
            </Typography>
            
            {config.instructions.required.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" fontWeight="bold">
                  Kolom wajib:
                </Typography>
                <Box component="ul" sx={{ pl: 2 }}>
                  {config.instructions.required.map((field, index) => (
                    <li key={index}>
                      <Typography variant="body2">{field}</Typography>
                    </li>
                  ))}
                </Box>
              </Box>
            )}

            {config.instructions.optional.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" fontWeight="bold">
                  Kolom opsional:
                </Typography>
                <Box component="ul" sx={{ pl: 2 }}>
                  {config.instructions.optional.map((field, index) => (
                    <li key={index}>
                      <Typography variant="body2">{field}</Typography>
                    </li>
                  ))}
                </Box>
              </Box>
            )}

            {config.instructions.notes.length > 0 && (
              <Box sx={{ mb: 2 }}>
                <Typography variant="body2" fontWeight="bold">
                  Catatan:
                </Typography>
                <Box component="ul" sx={{ pl: 2 }}>
                  {config.instructions.notes.map((note, index) => (
                    <li key={index}>
                      <Typography variant="body2">{note}</Typography>
                    </li>
                  ))}
                </Box>
              </Box>
            )}

            {config.templateUrl && (
              <Button
                variant="outlined"
                component="a"
                href={config.templateUrl}
                download
                startIcon={<i className='tabler-download' />}
                size="small"
              >
                Download Template
              </Button>
            )}
          </CardContent>
        </Card>

        <Box sx={{ mb: 3 }}>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileSelect}
            style={{ display: 'none' }}
          />
          <Button
            variant="outlined"
            onClick={() => fileInputRef.current?.click()}
            startIcon={<i className='tabler-upload' />}
            fullWidth
            size="large"
          >
            Pilih File Excel
          </Button>
          {file && (
            <Typography variant="body2" sx={{ mt: 1, textAlign: 'center' }}>
              File: {file.name} ({(file.size / 1024).toFixed(2)} KB)
            </Typography>
          )}
        </Box>

        {importResult && (
          <Alert 
            severity={importResult.success ? 'success' : 'error'}
            sx={{ mb: 2 }}
          >
            {importResult.message || importResult.error}
          </Alert>
        )}

        {importResult?.data && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="body2" fontWeight="bold">
              Detail Hasil Import:
            </Typography>
            <Typography variant="body2">
              Berhasil: {importResult.data.success} data
            </Typography>
            <Typography variant="body2">
              Gagal: {importResult.data.failed} data
            </Typography>

            {importResult.data.errors.length > 0 && (
              <Box sx={{ mt: 1 }}>
                <Typography variant="body2" fontWeight="bold" color="error">
                  Error Details:
                </Typography>
                {importResult.data.errors.slice(0, 5).map((error: string, index: number) => (
                  <Typography key={index} variant="body2" color="error" fontSize="12px">
                    • {error}
                  </Typography>
                ))}
                {importResult.data.errors.length > 5 && (
                  <Typography variant="body2" color="error" fontSize="12px">
                    • Dan {importResult.data.errors.length - 5} error lainnya...
                  </Typography>
                )}
              </Box>
            )}
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} disabled={isImporting}>
          Tutup
        </Button>
        <Button
          variant="contained"
          onClick={handleImport}
          disabled={!file || isImporting}
          startIcon={isImporting ? <CircularProgress size={16} /> : <i className='tabler-file-import' />}
        >
          {isImporting ? 'Mengimport...' : 'Import Data'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}