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
  Chip,
  CircularProgress,
  Grid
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

const ViewPurchasePage =  ({ id }: { id: string }) => {
 
  const router = useRouter()
  const purchaseId = id

  const [purchase, setPurchase] = useState<PurchaseDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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
      } else {
        setError(result.error || 'Gagal memuat data pembelian')
      }
    } catch (err) {
      console.error('Error fetching purchase:', err)
      setError('Terjadi kesalahan saat memuat data')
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

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '50vh' }}>
        <CircularProgress />
      </Box>
    )
  }

  if (error || !purchase) {
    return (
      <Box sx={{ p: 4 }}>
        <Typography color='error' gutterBottom>
          {error || 'Data pembelian tidak ditemukan'}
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
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant='h4' fontWeight='bold'>
          Detail Pembelian
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button
            variant='outlined'
            onClick={() => router.push(`/apps/casandra/transaksi/pembelian/print/${purchaseId}`)}
            startIcon={<i className='tabler-printer' />}
          >
            Cetak
          </Button>
          <Button
            variant='contained'
            onClick={() => router.push(`/apps/casandra/transaksi/pembelian/edit/${purchaseId}`)}
            startIcon={<i className='tabler-edit' />}
          >
            Edit
          </Button>
          <Button
            variant='tonal'
            onClick={() => router.push('/en/apps/casandra/transaksi/pembelian')}
          >
            Kembali
          </Button>
        </Box>
      </Box>

      <Grid container spacing={3}>
        {/* Informasi Utama */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant='h6' gutterBottom>
                Informasi Pembelian
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant='body2' color='text.secondary'>Kode Pembelian:</Typography>
                  <Typography variant='body2' fontWeight='bold'>{purchase.code}</Typography>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant='body2' color='text.secondary'>Tanggal:</Typography>
                  <Typography variant='body2'>
                    {new Date(purchase.date).toLocaleDateString('id-ID', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </Typography>
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant='body2' color='text.secondary'>Jenis Pembelian:</Typography>
                  <Chip 
                    label={purchase.purchaseType.name} 
                    size='small' 
                    color='primary' 
                    variant='outlined'
                  />
                </Box>
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant='body2' color='text.secondary'>Operator:</Typography>
                  <Typography variant='body2'>{purchase.user.name}</Typography>
                </Box>
                
                {purchase.description && (
                  <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant='body2' color='text.secondary'>Keterangan:</Typography>
                    <Typography variant='body2'>{purchase.description}</Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Ringkasan Total */}
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant='h6' gutterBottom>
                Ringkasan
              </Typography>
              <Divider sx={{ mb: 2 }} />
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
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
                  <Typography variant='body2' fontWeight='bold' color='error'>
                    Rp {totals.totalPotongan.toLocaleString('id-ID')}
                  </Typography>
                </Box>
                
                <Divider />
                
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                  <Typography variant='h6'>Total Akhir:</Typography>
                  <Typography variant='h6' color='primary' fontWeight='bold'>
                    Rp {totals.totalPrice.toLocaleString('id-ID')}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        {/* Daftar Item */}
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant='h6' gutterBottom>
                Daftar Barang ({purchase.items.length} item)
              </Typography>
              <Divider sx={{ mb: 3 }} />
              
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {purchase.items.map((item, index) => (
                  <Card key={item.id} variant='outlined' sx={{ p: 2 }}>
                    <Grid container spacing={2} alignItems='center'>
                      <Grid item xs={12} md={3}>
                        <Typography variant='subtitle2' fontWeight='bold'>
                          Item #{index + 1}
                        </Typography>
                        {item.Item?.barcode && (
                          <Typography variant='body2' color='text.secondary'>
                            Barcode: {item.Item.barcode}
                          </Typography>
                        )}
                        {item.Item?.stockItem?.code && (
                          <Typography variant='body2' color='text.secondary'>
                            Kode: {item.Item.stockItem.code}
                          </Typography>
                        )}
                      </Grid>
                      
                      <Grid item xs={6} md={2}>
                        <Typography variant='body2'>Berat</Typography>
                        <Typography variant='body1' fontWeight='bold'>
                          {item.weight} g
                        </Typography>
                      </Grid>
                      
                      <Grid item xs={6} md={1}>
                        <Typography variant='body2'>Qty</Typography>
                        <Typography variant='body1' fontWeight='bold'>
                          {item.quantity}
                        </Typography>
                      </Grid>
                      
                      <Grid item xs={6} md={2}>
                        <Typography variant='body2'>Harga</Typography>
                        <Typography variant='body1' fontWeight='bold'>
                          Rp {item.price.toLocaleString('id-ID')}
                        </Typography>
                      </Grid>
                      
                      <Grid item xs={6} md={2}>
                        <Typography variant='body2'>Potongan</Typography>
                        <Typography variant='body1' color='error' fontWeight='bold'>
                          Rp {item.potongan.toLocaleString('id-ID')}
                        </Typography>
                      </Grid>
                      
                      <Grid item xs={12} md={2}>
                        <Typography variant='body2'>Subtotal</Typography>
                        <Typography variant='body1' fontWeight='bold' color='primary'>
                          Rp {((item.price * item.weight * item.quantity) - item.potongan).toLocaleString('id-ID')}
                        </Typography>
                      </Grid>
                    </Grid>
                    
                    {/* Status Badge */}
                    <Box sx={{ mt: 1, display: 'flex', justifyContent: 'flex-end' }}>
                      <Chip
                        label={item.status}
                        size='small'
                        color={
                          item.status === 'selesai' ? 'success' :
                          item.status === 'proses' ? 'warning' :
                          item.status === 'batal' ? 'error' : 'default'
                        }
                        variant='outlined'
                      />
                    </Box>
                  </Card>
                ))}
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}

export default ViewPurchasePage
