'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useForm, Controller } from 'react-hook-form'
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
  IconButton,
  Autocomplete
} from '@mui/material'

type StockItem = {
  id: string
  code: string
  barcode: string
  berat: number
  item_type: { code: string; name: string }
  kadar: { code: string; rate: number }
}

type CartItem = {
  id: string
  stockItemId: string
  barcode: string
  itemCode: string
  itemType: string
  kadar: string
  berat: number
  systemQuantity: number
  systemWeight: number
  actualQuantity: number
  actualWeight: number
}

type StockOpnameForm = {
  code: string
  date: string
  description: string
}

interface AddStockOpnameFormProps {
  opnameId: string
}

const AddStockOpnameForm = ({ opnameId }: AddStockOpnameFormProps) =>  {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const router = useRouter()

  const [loading, setLoading] = useState(false)
  const [generatingCode, setGeneratingCode] = useState(false)
  const [searchingItem, setSearchingItem] = useState(false)
  const [searchResults, setSearchResults] = useState<StockItem[]>([])
  const [cart, setCart] = useState<CartItem[]>([])

  const { control, handleSubmit, setValue } = useForm<StockOpnameForm>({
    defaultValues: {
      code: '',
      date: new Date().toISOString().split('T')[0],
      description: ''
    }
  })

  // Generate kode opname
  useEffect(() => {
    generateCode()
  }, [])

  const generateCode = async () => {
    setGeneratingCode(true)
    try {
      const res = await fetch('/api/apps/casandra/stock-opname/generate-code')
      const result = await res.json()
      if (result.success) setValue('code', result.code)
    } finally {
      setGeneratingCode(false)
    }
  }

  // Search stock items
  const searchStockItems = async (searchValue: string) => {
    if (searchValue.length < 2) {
      setSearchResults([])
      return
    }
    setSearchingItem(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock/items/search?search=${searchValue}&limit=10`)
      const result = await res.json()
      if (result.success) setSearchResults(result.data)
    } finally {
      setSearchingItem(false)
    }
  }

  const addToCart = (stockItem: StockItem) => {
    const existing = cart.find(c => c.stockItemId === stockItem.id)
    if (existing) return
    setCart(prev => [
      ...prev,
      {
        id: Date.now().toString(),
        stockItemId: stockItem.id,
        barcode: stockItem.barcode,
        itemCode: stockItem.code,
        itemType: stockItem.item_type.name,
        kadar: stockItem.kadar.code,
        berat: Number(stockItem.berat),
        systemQuantity: 1,
        systemWeight: Number(stockItem.berat),
        actualQuantity: 0,
        actualWeight: 0
      }
    ])
  }

  const updateCartItem = (id: string, field: keyof CartItem, value: any) => {
    setCart(prev => prev.map(c => (c.id === id ? { ...c, [field]: value } : c)))
  }

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(c => c.id !== id))
  }

  const calculateTotals = () => {
    const totalSystemQty = cart.reduce((s, i) => s + i.systemQuantity, 0)
    const totalSystemWeight = cart.reduce((s, i) => s + i.systemWeight, 0)
    const totalActualQty = cart.reduce((s, i) => s + i.actualQuantity, 0)
    const totalActualWeight = cart.reduce((s, i) => s + i.actualWeight, 0)
    return { totalSystemQty, totalSystemWeight, totalActualQty, totalActualWeight }
  }

  const onSubmit = async (data: StockOpnameForm) => {
    if (cart.length === 0) {
      alert('Barang opname tidak boleh kosong')
      return
    }
    setLoading(true)
    try {
      const payload = {
        ...data,
        createdByEmail: userEmail,
        items: cart.map(c => ({
          stockItemId: c.stockItemId,
          systemQuantity: c.systemQuantity,
          systemWeight: c.systemWeight,
          actualQuantity: c.actualQuantity,
          actualWeight: c.actualWeight
        }))
      }
      const res = await fetch('/api/apps/casandra/stock-opname', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const result = await res.json()
      if (result.success) {
        alert('Stock opname berhasil dibuat')
        router.push('/en/apps/casandra/stok/stock-opname')
      } else {
        alert('Gagal: ' + result.error)
      }
    } finally {
      setLoading(false)
    }
  }

  const { totalSystemQty, totalSystemWeight, totalActualQty, totalActualWeight } = calculateTotals()

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant='h4' gutterBottom>Form Stock Opname</Typography>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={3}>
              <Grid item xs={12} md={4}>
                <Controller
                  name='code'
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label='Kode Opname' fullWidth disabled
                      InputProps={{ endAdornment: generatingCode && <CircularProgress size={20} /> }} />
                  )}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <Controller
                  name='date'
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} type='date' label='Tanggal' InputLabelProps={{ shrink: true }} fullWidth />
                  )}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <Controller
                  name='description'
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label='Keterangan' fullWidth />
                  )}
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Autocomplete barang */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant='h6' gutterBottom>Tambah Barang</Typography>
            <Autocomplete
              options={searchResults}
              getOptionLabel={o => `${o.barcode} - ${o.code}`}
              loading={searchingItem}
              onInputChange={(_, v) => searchStockItems(v)}
              onChange={(_, v) => v && addToCart(v)}
              filterOptions={x => x}
              noOptionsText='Tidak ada barang'
              renderInput={params => (
                <TextField {...params} label='Cari Barang' placeholder='Barcode/kode barang...' />
              )}
            />
          </CardContent>
        </Card>

        {/* Cart */}
        {cart.length > 0 && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant='h6' gutterBottom>Daftar Barang Opname</Typography>
              {cart.map(item => (
                <Box key={item.id} sx={{ border: '1px solid #ddd', p: 2, borderRadius: 1, mb: 1 }}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={2}><b>{item.barcode}</b></Grid>
                    <Grid item xs={12} md={2}>{item.itemCode}</Grid>
                    <Grid item xs={12} md={2}>{item.itemType}</Grid>
                    <Grid item xs={12} md={1}>{item.kadar}</Grid>
                    <Grid item xs={12} md={1}>{item.berat}g</Grid>
                    <Grid item xs={12} md={2}>
                      <TextField type='number' label='Qty Aktual' value={item.actualQuantity}
                        onChange={e => updateCartItem(item.id, 'actualQuantity', parseInt(e.target.value) || 0)} />
                    </Grid>
                    <Grid item xs={12} md={2}>
                      <TextField type='number' label='Berat Aktual' value={item.actualWeight}
                        onChange={e => updateCartItem(item.id, 'actualWeight', parseFloat(e.target.value) || 0)} />
                    </Grid>
                    <Grid item xs={12} md={1}>
                      <IconButton onClick={() => removeFromCart(item.id)}><i className='tabler-x' /></IconButton>
                    </Grid>
                  </Grid>
                </Box>
              ))}
              <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
                <Typography>Total System Qty: {totalSystemQty}</Typography>
                <Typography>Total System Berat: {totalSystemWeight} g</Typography>
                <Typography>Total Aktual Qty: {totalActualQty}</Typography>
                <Typography>Total Aktual Berat: {totalActualWeight} g</Typography>
              </Box>
            </CardContent>
          </Card>
        )}

        <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
          <Button type='submit' variant='contained' disabled={loading || cart.length === 0}>
            {loading ? <CircularProgress size={20} /> : 'Simpan Draft'}
          </Button>
          <Button type='button' variant='outlined' color='error' onClick={() => router.back()}>Batal</Button>
        </Box>
      </form>
    </Box>
  )
}

export default AddStockOpnameForm
