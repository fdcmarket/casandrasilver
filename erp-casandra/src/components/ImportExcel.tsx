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
  Alert
} from '@mui/material'
import CustomTextField from '@core/components/mui/TextField'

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

      const response = await fetch(`/api/apps/casandra/import/${module}`, {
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
        error: 'Terjadi kesalahan saat mengimport data'
      })
    } finally {
      setIsImporting(false)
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

  const getModuleTitle = () => {
    switch (module) {
      case 'customer':
        return 'Customer'
      default:
        return module
    }
  }

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <Box sx={{ p: 4, pb: 3 }}>
        <DialogTitle sx={{ p: 0, mb: 3 }}>
          Import {getModuleTitle()} dari Excel
        </DialogTitle>

        <DialogContent sx={{ p: 0, mb: 3 }}>
          <Box sx={{ mb: 4 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Format file Excel yang didukung:
            </Typography>
            <Box component="ul" sx={{ pl: 2, mb: 2 }}>
              <li>
                <Typography variant="body2">
                  <strong>Kolom wajib:</strong> Username, No_telpon
                </Typography>
              </li>
              <li>
                <Typography variant="body2">
                  <strong>Kolom opsional:</strong> Email, Tgl_lahir, status, No_member
                </Typography>
              </li>
              <li>
                <Typography variant="body2">
                  <strong>Status:</strong> U = UMUM, jika ada No_member = MEMBER
                </Typography>
              </li>
            </Box>

            <Button
              variant="outlined"
              component="a"
              href="/templates/import-customer-template.xlsx"
              download
              startIcon={<i className="tabler-download" />}
              size="small"
            >
              Download Template
            </Button>
          </Box>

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
              startIcon={<i className="tabler-upload" />}
              fullWidth
            >
              Pilih File Excel
            </Button>
            {file && (
              <Typography variant="body2" sx={{ mt: 1, textAlign: 'center' }}>
                File: {file.name}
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

        <DialogActions sx={{ p: 0 }}>
          <Button onClick={handleClose} disabled={isImporting}>
            Batal
          </Button>
          <Button
            variant="contained"
            onClick={handleImport}
            disabled={!file || isImporting}
            startIcon={isImporting ? <CircularProgress size={16} /> : null}
          >
            {isImporting ? 'Mengimport...' : 'Import Data'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  )
}