'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Button,
  Divider,
  Grid,
  TextField,
  MenuItem,
  CircularProgress,
  Alert
} from '@mui/material'

type PurchaseType = { id: string; code: string; name: string }
type PurchaseDetail = {
  id: string
  code: string
  date: string
  description?: string
  purchaseTypeId: string
  items: Array<{
    id: string
    itemTypeId: string
    weight: number
    quantity: number
    potongan: number
    price: number
    status: string
  }>
}

const EditPurchasePage =  ({ id }: { id: string }) => {
  const params = useParams()
  const router = useRouter()
  const { data: session } = useSession()
  const purchaseId = id

  const [purchase, setPurchase] = useState<PurchaseDetail | null>(null)
  const [purchaseTypes, setPurchaseTypes] = useState<PurchaseType[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Form state
  const [formData, setFormData] = useState({
    date: '',
    purchaseTypeId: '',
    description: ''
  })

  useEffect(() => {
    fetchData()
  }, [purchaseId])

  const fetchData = async () => {
    try {
      setLoading(true)
      const [purchaseRes, typesRes] = await Promise.all([
        fetch(`/api/apps/casandra/purchase/${purchaseId}`),
        fetch('/api/apps/casandra/master/master-jenis-pembelian-barang')
      ])

      const purchaseResult = await purchaseRes.json()
      const typesResult = await typesRes.json()

      if (purchaseResult.success && typesResult.success) {
        setPurchase(purchaseResult.data)
        setPurchaseTypes(typesResult.data)
        
        // Set form data
        setFormData({
          date: purchaseResult.data.date.split('T')[0],
          purchaseTypeId: purchaseResult.data.purchaseTypeId,
          description: purchaseResult.data.description || ''
        })
      } else {
        setError('Gagal memuat data pembelian')
      }
    } catch (err) {
      console.error('Error fetching data:', err)
      setError('Terjadi kesalahan saat memuat data')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!purchase) return

    try {
      setSaving(true)
      
      const payload = {
        ...formData,
        updatedByEmail: session?.user?.email
      }

      const res = await fetch(`/api/apps/casandra/purchase/${purchaseId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      const result = await res.json()

      if (result.success) {
        alert('Pembelian berhasil diperbarui')
        router.push(`/apps/casandra/transaksi/pembelian/view/${purchaseId}`)
      } else {
        setError(result.error || 'Gagal memperbarui pembelian')
      }
    } catch (err) {
      console.error('Error updating purchase:', err)
      setError('Terjadi kesalahan saat menyimpan')
    } finally {
      setSaving(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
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
        <Alert severity='error' sx={{ mb: 2 }}>
          {error || 'Data pembelian tidak ditemukan'}
        </Alert>
        <Button variant='contained' onClick={() => router.push('/en/apps/casandra/transaksi/pembelian')}>
          Kembali ke Daftar
        </Button>
      </Box>
    )
  }

  return (
    <Box sx={{ p: 4 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 4 }}>
        <Typography variant='h4' fontWeight='bold'>
          Edit Pembelian
        </Typography>
        <Button
          variant='tonal'
          onClick={() => router.push(`/apps/casandra/transaksi/pembelian/view/${purchaseId}`)}
        >
          Kembali
        </Button>
      </Box>

      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          {/* Informasi Utama */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant='h6' gutterBottom>
                  Informasi Pembelian
                </Typography>
                <Divider sx={{ mb: 3 }} />
                
                <Grid container spacing={3}>
                  <Grid item xs={12} md={6}>
                    <TextField
                      label='Kode Pembelian'
                      value={purchase.code}
                      fullWidth
                      disabled
                      helperText='Kode pembelian tidak dapat diubah'
                    />
                  </Grid>
                  
                  <Grid item xs={12} md={6}>
                    <TextField
                      type='date'
                      label='Tanggal Pembelian'
                      value={formData.date}
                      onChange={(e) => handleInputChange('date', e.target.value)}
                      fullWidth
                      InputLabelProps={{ shrink: true }}
                      required
                    />
                  </Grid>
                  
                  <Grid item xs={12} md={6}>
                    <TextField
                      select
                      label='Jenis Pembelian'
                      value={formData.purchaseTypeId}
                      onChange={(e) => handleInputChange('purchaseTypeId', e.target.value)}
                      fullWidth
                      required
                    >
                      <MenuItem value=''>Pilih Jenis Pembelian</MenuItem>
                      {purchaseTypes.map(type => (
                        <MenuItem key={type.id} value={type.id}>
                          {type.code} - {type.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  </Grid>
                  
                  <Grid item xs={12}>
                    <TextField
                      label='Keterangan'
                      value={formData.description}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      fullWidth
                      multiline
                      rows={3}
                      placeholder='Tambahkan keterangan jika diperlukan...'
                    />
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Informasi Item (Read-only) */}
          <Grid item xs={12}>
            <Card>
              <CardContent>
                <Typography variant='h6' gutterBottom>
                  Daftar Barang
                </Typography>
                <Typography variant='body2' color='text.secondary' sx={{ mb: 2 }}>
                  Detail barang tidak dapat diubah melalui halaman ini
                </Typography>
                <Divider sx={{ mb: 3 }} />
                
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  <Grid item xs={3}>
                    <Typography variant='subtitle2'>Barang</Typography>
                  </Grid>
                  <Grid item xs={2}>
                    <Typography variant='subtitle2'>Berat (g)</Typography>
                  </Grid>
                  <Grid item xs={1}>
                    <Typography variant='subtitle2'>Qty</Typography>
                  </Grid>
                  <Grid item xs={2}>
                    <Typography variant='subtitle2'>Harga</Typography>
                  </Grid>
                  <Grid item xs={2}>
                    <Typography variant='subtitle2'>Potongan</Typography>
                  </Grid>
                  <Grid item xs={2}>
                    <Typography variant='subtitle2'>Subtotal</Typography>
                  </Grid>
                </Grid>
                
                {purchase.items.map((item, index) => (
                  <Grid key={item.id} container spacing={2} sx={{ mb: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                    <Grid item xs={3}>
                      <Typography variant='body2'>Item #{index + 1}</Typography>
                    </Grid>
                    <Grid item xs={2}>
                      <Typography variant='body2'>{item.weight}</Typography>
                    </Grid>
                    <Grid item xs={1}>
                      <Typography variant='body2'>{item.quantity}</Typography>
                    </Grid>
                    <Grid item xs={2}>
                      <Typography variant='body2'>Rp {item.price.toLocaleString('id-ID')}</Typography>
                    </Grid>
                    <Grid item xs={2}>
                      <Typography variant='body2'>Rp {item.potongan.toLocaleString('id-ID')}</Typography>
                    </Grid>
                    <Grid item xs={2}>
                      <Typography variant='body2' fontWeight='bold'>
                        Rp {((item.price * item.weight * item.quantity) - item.potongan).toLocaleString('id-ID')}
                      </Typography>
                    </Grid>
                  </Grid>
                ))}
              </CardContent>
            </Card>
          </Grid>

          {/* Action Buttons */}
          <Grid item xs={12}>
            <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
              <Button
                variant='outlined'
                onClick={() => router.push(`/apps/casandra/transaksi/pembelian/view/${purchaseId}`)}
                disabled={saving}
              >
                Batal
              </Button>
              <Button
                type='submit'
                variant='contained'
                disabled={saving}
                startIcon={saving ? <CircularProgress size={16} /> : null}
              >
                {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </Box>
          </Grid>
        </Grid>
      </form>
    </Box>
  )
}

export default EditPurchasePage
