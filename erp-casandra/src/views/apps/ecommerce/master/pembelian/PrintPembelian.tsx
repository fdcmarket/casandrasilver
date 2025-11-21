'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Divider,
  Grid,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress
} from '@mui/material'

type PurchaseDetail = {
  id: string
  code: string
  date: string
  description?: string
  created_at: string
  user: { id: string; name: string; email: string }
  purchaseType: { id: string; code: string; name: string }
  items: Array<{
    id: string
    weight: number
    quantity: number
    potongan: number
    price: number
    status: string
    Item?: {
      id: string
      barcode?: string
      model?: string
      stockItem?: {
        code: string
        item_type: { name: string }
        kadar?: { code: string }
      }
    }
  }>
}

const PrintPurchasePage = () => {
  const params = useParams()
  const router = useRouter()
  const purchaseId = params.id as string

  const [purchase, setPurchase] = useState<PurchaseDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchPurchaseDetail()
  }, [purchaseId])

  const fetchPurchaseDetail = async () => {
    try {
      setLoading(true)
      const res = await fetch(`/api/apps/casandra/purchase/${purchaseId}`)
      const result = await res.json()

      if (result.success) {
        setPurchase(result.data)
      }
    } catch (err) {
      console.error('Error fetching purchase:', err)
    } finally {
      setLoading(false)
    }
  }

  const calculateTotals = () => {
    if (!purchase?.items) return { totalWeight: 0, totalPrice: 0, totalItems: 0, totalPotongan: 0 }

    const totalItems = purchase.items.reduce((sum, item) => sum + item.quantity, 0)
    const totalWeight = purchase.items.reduce((sum, item) => sum + (item.weight * item.quantity), 0)
    const totalHargaBarang = purchase.items.reduce((sum, item) => sum + (item.price * item.weight * item.quantity), 0)
    const totalPotongan = purchase.items.reduce((sum, item) => sum + item.potongan, 0)
    const totalPrice = totalHargaBarang - totalPotongan

    return {
      totalItems,
      totalWeight: Number(totalWeight.toFixed(2)),
      totalHargaBarang: Number(totalHargaBarang.toFixed(2)),
      totalPotongan: Number(totalPotongan.toFixed(2)),
      totalPrice: Number(totalPrice.toFixed(2))
    }
  }

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  if (!purchase) {
    return (
      <Box sx={{ p: 4 }}>
        <Typography color='error' gutterBottom>
          Data pembelian tidak ditemukan
        </Typography>
        <Button variant='contained' onClick={() => router.push('/en/apps/casandra/transaksi/pembelian')}>
          Kembali ke Daftar
        </Button>
      </Box>
    )
  }

  const totals = calculateTotals()

  return (
    <Box sx={{ p: 4 }}>
      {/* Print Controls */}
      <Box sx={{ mb: 3, display: 'flex', gap: 2, justifyContent: 'flex-end', '@media print': { display: 'none' } }}>
        <Button
          variant='contained'
          onClick={handlePrint}
          startIcon={<i className='tabler-printer' />}
        >
          Cetak
        </Button>
        <Button
          variant='outlined'
          onClick={() => router.push(`/apps/casandra/transaksi/pembelian/view/${purchaseId}`)}
        >
          Kembali
        </Button>
      </Box>

      {/* Printable Content */}
      <Card sx={{ '@media print': { boxShadow: 'none', border: '1px solid #ddd' } }}>
        <CardContent>
          {/* Header */}
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant='h4' fontWeight='bold' gutterBottom>
              NOTA PEMBELIAN
            </Typography>
            <Typography variant='h6' color='text.secondary'>
              {purchase.code}
            </Typography>
          </Box>

          <Divider sx={{ mb: 3 }} />

          <Grid container spacing={4}>
            {/* Informasi Pembelian */}
            <Grid item xs={12} md={6}>
              <Typography variant='h6' gutterBottom>
                Informasi Pembelian
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box sx={{ display: 'flex' }}>
                  <Typography variant='body2' sx={{ minWidth: 120 }}>Kode:</Typography>
                  <Typography variant='body2' fontWeight='bold'>{purchase.code}</Typography>
                </Box>
                
                <Box sx={{ display: 'flex' }}>
                  <Typography variant='body2' sx={{ minWidth: 120 }}>Tanggal:</Typography>
                  <Typography variant='body2'>
                    {new Date(purchase.date).toLocaleDateString('id-ID', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </Typography>
                </Box>
                
                <Box sx={{ display: 'flex' }}>
                  <Typography variant='body2' sx={{ minWidth: 120 }}>Jenis:</Typography>
                  <Typography variant='body2'>{purchase.purchaseType.name}</Typography>
                </Box>
                
                <Box sx={{ display: 'flex' }}>
                  <Typography variant='body2' sx={{ minWidth: 120 }}>Operator:</Typography>
                  <Typography variant='body2'>{purchase.user.name}</Typography>
                </Box>
                
                {purchase.description && (
                  <Box sx={{ display: 'flex' }}>
                    <Typography variant='body2' sx={{ minWidth: 120 }}>Keterangan:</Typography>
                    <Typography variant='body2'>{purchase.description}</Typography>
                  </Box>
                )}
              </Box>
            </Grid>

            {/* Ringkasan */}
            <Grid item xs={12} md={6}>
              <Typography variant='h6' gutterBottom>
                Ringkasan
              </Typography>
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant='body2'>Jumlah Barang:</Typography>
                  <Typography variant='body2' fontWeight='bold'>{totals.totalItems} item</Typography>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant='body2'>Total Berat:</Typography>
                  <Typography variant='body2' fontWeight='bold'>{totals.totalWeight} gram</Typography>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant='body2'>Total Harga Barang:</Typography>
                  <Typography variant='body2' fontWeight='bold'>
                    Rp {totals.totalHargaBarang.toLocaleString('id-ID')}
                  </Typography>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant='body2'>Total Potongan:</Typography>
                  <Typography variant='body2' fontWeight='bold'>
                    Rp {totals.totalPotongan.toLocaleString('id-ID')}
                  </Typography>
                </Box>
                
                <Divider />
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant='h6'>TOTAL AKHIR:</Typography>
                  <Typography variant='h6' fontWeight='bold'>
                    Rp {totals.totalPrice.toLocaleString('id-ID')}
                  </Typography>
                </Box>
              </Box>
            </Grid>
          </Grid>

          <Divider sx={{ my: 3 }} />

          {/* Tabel Barang */}
          <Typography variant='h6' gutterBottom>
            Daftar Barang
          </Typography>
          
          <TableContainer component={Paper} variant='outlined'>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell><strong>No</strong></TableCell>
                  <TableCell><strong>Barang</strong></TableCell>
                  <TableCell align='right'><strong>Berat (g)</strong></TableCell>
                  <TableCell align='right'><strong>Qty</strong></TableCell>
                  <TableCell align='right'><strong>Harga</strong></TableCell>
                  <TableCell align='right'><strong>Potongan</strong></TableCell>
                  <TableCell align='right'><strong>Subtotal</strong></TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {purchase.items.map((item, index) => (
                  <TableRow key={item.id}>
                    <TableCell>{index + 1}</TableCell>
                    <TableCell>
                      {item.Item?.stockItem?.item_type?.name || 'Barang'}
                      {item.Item?.barcode && ` (${item.Item.barcode})`}
                    </TableCell>
                    <TableCell align='right'>{item.weight}</TableCell>
                    <TableCell align='right'>{item.quantity}</TableCell>
                    <TableCell align='right'>Rp {item.price.toLocaleString('id-ID')}</TableCell>
                    <TableCell align='right'>Rp {item.potongan.toLocaleString('id-ID')}</TableCell>
                    <TableCell align='right' fontWeight='bold'>
                      Rp {((item.price * item.weight * item.quantity) - item.potongan).toLocaleString('id-ID')}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {/* Footer */}
          <Box sx={{ mt: 6, display: 'flex', justifyContent: 'space-between' }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant='body2' gutterBottom>
                Disiapkan oleh,
              </Typography>
              <Box sx={{ height: 80, borderBottom: '1px solid #000', mb: 1 }} />
              <Typography variant='body2'>
                {purchase.user.name}
              </Typography>
            </Box>
            
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant='body2' gutterBottom>
                Diterima oleh,
              </Typography>
              <Box sx={{ height: 80, borderBottom: '1px solid #000', mb: 1 }} />
              <Typography variant='body2'>
                (___________________)
              </Typography>
            </Box>
          </Box>

          {/* Print Timestamp */}
          <Box sx={{ mt: 4, textAlign: 'center', '@media print': { display: 'block' } }}>
            <Typography variant='caption' color='text.secondary'>
              Dicetak pada: {new Date().toLocaleString('id-ID')}
            </Typography>
          </Box>
        </CardContent>
      </Card>

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body {
            margin: 0;
            padding: 20px;
            background: white;
          }
          .MuiCard-root {
            box-shadow: none !important;
            border: 1px solid #ddd !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </Box>
  )
}

export default PrintPurchasePage
