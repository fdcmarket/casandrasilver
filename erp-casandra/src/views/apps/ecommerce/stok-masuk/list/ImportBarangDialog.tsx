'use client'

import { useState, useEffect } from 'react'
import {
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Box,
  CircularProgress,
  Checkbox,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Paper,
  Card,
  CardContent,
  Alert
} from '@mui/material'



type PurchaseItem = {
  id: string
  weight: number
  quantity: number
  price: number
  potongan: number
  status: string
  purchase: {
    code: string
    date: string
  }
  Item?: {
    id: string
    barcode: string
    model: string
    stockItem: {
      code: string
      name: string
      item_type: {
        name: string
      }
      kadar: {
        code: string
      }
    }
  }
}

type ImportBarangDialogProps = {
  open: boolean
  onClose: () => void
  onImport: (items: any[]) => void
}

const ImportBarangDialog = ({ open, onClose, onImport }: ImportBarangDialogProps) => {
  const [purchaseItems, setPurchaseItems] = useState<PurchaseItem[]>([])
  const [selectedItems, setSelectedItems] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [importing, setImporting] = useState(false)

  // Fetch purchase items dengan status cucian
  const fetchPurchaseItems = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/apps/casandra/purchase/re-purchase?page=1&limit=10&sortBy=created_at&sortOrder=desc&search=&filterField=purchase.code&filterOperator=contains&filterValue=&status=cucian')
      const result = await res.json()
      
      if (result.success) {
        setPurchaseItems(result.data)
      } else {
        console.error('Gagal memuat data:', result.error)
      }
    } catch (error) {
      console.error('Error fetching purchase items:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open) {
      fetchPurchaseItems()
      setSelectedItems([])
    }
  }, [open])

  const handleSelectAll = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.checked) {
      setSelectedItems(purchaseItems.map(item => item.id))
    } else {
      setSelectedItems([])
    }
  }

  const handleSelectItem = (itemId: string) => {
    setSelectedItems(prev =>
      prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    )
  }

  const handleImport = async () => {
    if (selectedItems.length === 0) {
      alert('Pilih minimal satu item untuk diimport')
      return
    }
  
    setImporting(true)
    try {
      // Ambil hanya item yang dipilih
      const itemsToImport = purchaseItems.filter(item => selectedItems.includes(item.id))
  
      // Mapping data API → struktur keranjang
      const transformedItems = itemsToImport.map(item => ({
        id: item.id,
        kode_barang: item.kode_barang || 'UNKNOWN',
        berat: Number(item.berat) || 0,
        quantity: Number(item.quantity) || 1,
        price: Number(item.harga) || 0,
        fee: 0, // Default bisa diubah sesuai kebutuhan
        barcode: item.barcode || '',
        model: item.model || '',
        keterangan: `Import dari pembelian ${item.kode_pembelian}`,
        // Informasi tambahan
        purchaseItemId: item.id,
        purchaseCode: item.kode_pembelian,
        itemType: item.jenis || '-',
        kadar: item.kadar || '-',
        tanggal: item.tanggal,
        status: item.status
      }))
  
      // Kirim ke parent handler
      onImport(transformedItems)
      onClose()
      setSelectedItems([])
  
    } catch (error) {
      console.error('Error during import:', error)
      alert('Terjadi kesalahan saat import barang')
    } finally {
      setImporting(false)
    }
  }
  

  const selectedCount = selectedItems.length
  const totalWeight = purchaseItems
    .filter(item => selectedItems.includes(item.id))
    .reduce((sum, item) => sum + (Number(item.weight) * item.quantity), 0)

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        <Typography variant="h5" component="div">
          Import Barang dari Pembelian (Status: Cucian)
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Pilih barang dari daftar pembelian dengan status cucian
        </Typography>
      </DialogTitle>

      <DialogContent>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
            <CircularProgress />
          </Box>
        ) : purchaseItems.length === 0 ? (
          <Alert severity="info">
            Tidak ada barang dengan status cucian yang tersedia untuk diimport.
          </Alert>
        ) : (
          <>
            {/* Summary */}
            <Card sx={{ mb: 2, bgcolor: 'primary.light' }}>
              <CardContent sx={{ py: 2 }}>
                <Box display="flex" justifyContent="space-between" alignItems="center">
                  <Typography variant="body2">
                    <strong>{selectedCount}</strong> item terpilih • 
                    Total Berat: <strong>{totalWeight.toFixed(2)}</strong> gram
                  </Typography>
                  <Box display="flex" alignItems="center" gap={1}>
                    <Checkbox
                      indeterminate={selectedCount > 0 && selectedCount < purchaseItems.length}
                      checked={selectedCount === purchaseItems.length}
                      onChange={handleSelectAll}
                    />
                    <Typography variant="body2">Pilih Semua</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>

            {/* Table */}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell padding="checkbox">
                      <Checkbox
                        indeterminate={selectedCount > 0 && selectedCount < purchaseItems.length}
                        checked={selectedCount === purchaseItems.length}
                        onChange={handleSelectAll}
                      />
                    </TableCell>
                    <TableCell>Kode Pembelian</TableCell>
                    <TableCell>Kode Barang</TableCell>
                    <TableCell>Jenis</TableCell>
                    <TableCell>Kadar</TableCell>
                    <TableCell>Barcode</TableCell>
                    <TableCell align="right">Berat (g)</TableCell>
                    <TableCell align="right">Quantity</TableCell>
                    <TableCell align="right">Harga</TableCell>
                    <TableCell>Model</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                {purchaseItems.map((item) => (
                  <TableRow
                    key={item.id}
                    sx={{
                      '&:hover': { backgroundColor: 'action.hover' },
                      backgroundColor: selectedItems.includes(item.id)
                        ? 'action.selected'
                        : 'inherit'
                    }}
                  >
                    <TableCell padding="checkbox">
                      <Checkbox
                        checked={selectedItems.includes(item.id)}
                        onChange={() => handleSelectItem(item.id)}
                      />
                    </TableCell>

                    {/* Kode Pembelian */}
                    <TableCell>
                      <Typography variant="body2" fontWeight="medium">
                        {item.kode_pembelian || '-'}
                      </Typography>
                    </TableCell>

                    {/* Kode Barang */}
                    <TableCell>{item.kode_barang || 'N/A'}</TableCell>

                    {/* Jenis */}
                    <TableCell>{item.jenis || 'N/A'}</TableCell>

                    {/* Kadar */}
                    <TableCell>{item.kadar || 'N/A'}</TableCell>

                    {/* Barcode */}
                    <TableCell>{item.barcode || 'N/A'}</TableCell>

                    {/* Berat */}
                    <TableCell align="right">
                      {Number(item.berat || 0).toLocaleString('id-ID', {
                        minimumFractionDigits: 2
                      })}
                    </TableCell>

                    {/* Quantity */}
                    <TableCell align="right">{item.quantity}</TableCell>

                    {/* Harga */}
                    <TableCell align="right">
                      Rp {Number(item.harga || 0).toLocaleString('id-ID')}
                    </TableCell>

                    {/* Model */}
                    <TableCell>{item.model || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>

              </Table>
            </TableContainer>
          </>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose} disabled={importing}>
          Batal
        </Button>
        <Button 
          onClick={handleImport}
          variant="contained"
          disabled={selectedCount === 0 || importing}
          startIcon={importing ? <CircularProgress size={16} /> : null}
        >
          {importing ? 'Mengimport...' : `Import ${selectedCount} Item`}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ImportBarangDialog
