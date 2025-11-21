'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  Button,
  TextField,
  Typography,
  Box,
  CircularProgress,
  Card,
  CardContent,
  Grid,
  Chip,
  Divider
} from '@mui/material'

type StockOpnameDetail = {
  id: string
  systemWeight: number
  systemQuantity: number
  actualWeight: number | null
  actualQuantity: number | null
  variance: number | null
  notes: string | null
  stockItem: {
    id: string
    code: string
    barcode: string
    berat: number
    item_type: { code: string; name: string }
    kadar: { code: string; rate: number }
  }
}

type StockOpname = {
  id: string
  code: string
  date: string
  status: string
  totalQuantity: number
  totalWeight: number
  actualTotalQuantity: number
  actualTotalWeight: number
  adjustmentRequired: boolean
  details: StockOpnameDetail[]
}

const InputStockOpnameForm = ({ opnameId }: { opnameId: string }) => {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const router = useRouter()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [stockOpname, setStockOpname] = useState<StockOpname | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)

  // Load stock opname data
  useEffect(() => {
    fetchStockOpname()
  }, [opnameId])

  const fetchStockOpname = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock-opname/details/${opnameId}`)
      const result = await res.json()

      if (result.success) {
        setStockOpname(result.data)
      } else {
        alert('Gagal memuat data stok opname')
      }
    } catch (error) {
      console.error('Error fetching stock opname:', error)
      alert('Terjadi kesalahan saat memuat data')
    } finally {
      setLoading(false)
    }
  }

  const updateDetail = async (detailId: string, actualWeight: number, actualQuantity: number, notes: string = '') => {
    setSaving(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock-opname/${opnameId}/details/${detailId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          actualWeight,
          actualQuantity,
          notes,
          inputByEmail: userEmail
        })
      })

      const result = await res.json()

      if (result.success) {
        // Refresh data
        await fetchStockOpname()
        // Move to next item
        if (currentIndex < (stockOpname?.details.length || 0) - 1) {
          setCurrentIndex(currentIndex + 1)
        }
      } else {
        alert('Gagal menyimpan data: ' + result.error)
      }
    } catch (error) {
      console.error('Error updating detail:', error)
      alert('Terjadi kesalahan saat menyimpan data')
    } finally {
      setSaving(false)
    }
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const actualWeight = parseFloat(formData.get('actualWeight') as string)
    const actualQuantity = parseInt(formData.get('actualQuantity') as string)
    const notes = formData.get('notes') as string

    if (!stockOpname?.details[currentIndex]) return

    updateDetail(stockOpname.details[currentIndex].id, actualWeight, actualQuantity, notes)
  }

  if (loading) {
    return (
      <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    )
  }

  if (!stockOpname) {
    return (
      <Box sx={{ p: 4 }}>
        <Typography variant='h6' color='error'>
          Data stok opname tidak ditemukan
        </Typography>
      </Box>
    )
  }

  const currentDetail = stockOpname.details[currentIndex]
  const progress = ((currentIndex + 1) / stockOpname.details.length) * 100

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant='h4' gutterBottom>
        Input Stok Opname - {stockOpname.code}
      </Typography>

      {/* Progress */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant='h6' gutterBottom>
            Progress: {currentIndex + 1} dari {stockOpname.details.length} barang
          </Typography>
          <Box sx={{ width: '100%', height: 20, bgcolor: 'grey.200', borderRadius: 10 }}>
            <Box 
              sx={{ 
                height: '100%', 
                bgcolor: 'primary.main', 
                borderRadius: 10,
                width: `${progress}%`,
                transition: 'width 0.3s ease'
              }} 
            />
          </Box>
        </CardContent>
      </Card>

      {currentDetail && (
        <Card>
          <CardContent>
            <Typography variant='h6' gutterBottom>
              Barang #{currentIndex + 1}
            </Typography>
            
            {/* Item Information */}
            <Grid container spacing={3} sx={{ mb: 3 }}>
              <Grid item xs={12} md={6}>
                <Typography variant='subtitle2'>Kode Barang</Typography>
                <Typography>{currentDetail.stockItem.code}</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant='subtitle2'>Barcode</Typography>
                <Typography>{currentDetail.stockItem.barcode}</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant='subtitle2'>Jenis</Typography>
                <Typography>{currentDetail.stockItem.item_type.name}</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant='subtitle2'>Kadar</Typography>
                <Typography>{currentDetail.stockItem.kadar.code}</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant='subtitle2'>Berat Sistem</Typography>
                <Typography>{Number(currentDetail.systemWeight).toLocaleString('id-ID')} gram</Typography>
              </Grid>
              <Grid item xs={12} md={6}>
                <Typography variant='subtitle2'>Quantity Sistem</Typography>
                <Typography>{currentDetail.systemQuantity}</Typography>
              </Grid>
            </Grid>

            <Divider sx={{ my: 3 }} />

            {/* Input Form */}
            <form onSubmit={handleSubmit}>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <TextField
                    name='actualWeight'
                    label='Berat Aktual (gram)'
                    type='number'
                    fullWidth
                    required
                    inputProps={{ step: "0.01", min: 0 }}
                    defaultValue={currentDetail.actualWeight || ''}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    name='actualQuantity'
                    label='Quantity Aktual'
                    type='number'
                    fullWidth
                    required
                    inputProps={{ min: 0 }}
                    defaultValue={currentDetail.actualQuantity || 1}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    name='notes'
                    label='Catatan'
                    multiline
                    rows={2}
                    fullWidth
                    placeholder='Catatan untuk barang ini...'
                    defaultValue={currentDetail.notes || ''}
                  />
                </Grid>
              </Grid>

              <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
                <Button 
                  type='submit' 
                  variant='contained'
                  disabled={saving}
                >
                  {saving ? <CircularProgress size={20} /> : 'Simpan & Lanjut'}
                </Button>
                
                {currentIndex > 0 && (
                  <Button 
                    type='button'
                    variant='outlined'
                    onClick={() => setCurrentIndex(currentIndex - 1)}
                  >
                    Sebelumnya
                  </Button>
                )}
              </Box>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Navigation */}
      {currentIndex === stockOpname.details.length - 1 && (
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant='h6' gutterBottom>
              Selesai!
            </Typography>
            <Typography>
              Anda telah menyelesaikan input semua barang. Total yang sudah diinput: {stockOpname.actualTotalQuantity} dari {stockOpname.totalQuantity} barang.
            </Typography>
            <Button 
              variant='contained'
              color='success'
              sx={{ mt: 2 }}
              onClick={() => router.push('/en/apps/casandra/stok/stok-opname')}
            >
              Kembali ke Daftar Stok Opname
            </Button>
          </CardContent>
        </Card>
      )}
    </Box>
  )
}

export default InputStockOpnameForm
