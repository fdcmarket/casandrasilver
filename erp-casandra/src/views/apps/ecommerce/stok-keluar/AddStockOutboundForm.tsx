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
  stockItemCodeId: string
  code: string
  barcode: string
  berat: number
  item_type: { code: string; name: string }
  kadar: { code: string; rate: number }
  quantity: number
}

type CartItem = {
  id: string
  stockItemCodeId: string
  stockItemId: string
  barcode: string
  itemCode: string
  itemType: string
  kadar: string
  berat: number
  quantity: number
}

type StockOutboundForm = {
  code: string
  date: string
  description: string
}

const AddStockOutboundForm = () => {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const router = useRouter()

  const [loading, setLoading] = useState(false)
  const [generatingCode, setGeneratingCode] = useState(false)
  const [searchingItem, setSearchingItem] = useState(false)
  const [searchResults, setSearchResults] = useState<StockItem[]>([])
  const [cart, setCart] = useState<CartItem[]>([])

  const { control, handleSubmit, setValue } = useForm<StockOutboundForm>({
    defaultValues: {
      code: '',
      date: new Date().toISOString().split('T')[0],
      description: ''
    }
  })

  // Generate code on component mount
  useEffect(() => {
    generateCode()
  }, [])

  const generateCode = async () => {
    setGeneratingCode(true)
    try {
      const res = await fetch('/api/apps/casandra/stock-outbond/generate-code')
      const result = await res.json()
      
      if (result.success) {
        setValue('code', result.code)
      }
    } catch (error) {
      console.error('Error generating code:', error)
    } finally {
      setGeneratingCode(false)
    }
  }

  // Search stock items for autocomplete
  const searchStockItems = async (searchValue: string) => {
    if (searchValue.length < 2) {
      setSearchResults([])
      return
    }

    setSearchingItem(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock/items/search?search=${searchValue}&limit=10`)
      const result = await res.json()
      
      if (result.success) {
        setSearchResults(result.data)
      }
    } catch (error) {
      console.error('Error searching stock items:', error)
    } finally {
      setSearchingItem(false)
    }
  }

  const addToCart = (stockItem: StockItem) => {
    const existingItem = cart.find(item => item.stockItemId === stockItem.id)
    
    if (existingItem) {
      // Update quantity if item already exists
      setCart(prev => prev.map(item =>
        item.stockItemId === stockItem.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ))
    } else {
      // Add new item to cart
      const newItem: CartItem = {
        id: Date.now().toString(),
        stockItemId: stockItem.id,
        stockItemCodeId: stockItem.stockItemCodeId,
        barcode: stockItem.barcode,
        itemCode: stockItem.code,
        itemType: stockItem.item_type.name,
        kadar: stockItem.kadar.code,
        berat: Number(stockItem.berat),
        quantity: stockItem.quantity
      }
      setCart(prev => [...prev, newItem])
    }
  }

  const updateCartItem = (id: string, field: string, value: any) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, [field]: value }
      }
      return item
    }))
  }

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id))
  }

  const calculateTotals = () => {
    const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0)
    const totalWeight = cart.reduce((sum, item) => sum + (item.berat * item.quantity), 0)

    return { totalQuantity, totalWeight }
  }

  const onSubmit = async (data: StockOutboundForm) => {
    if (cart.length === 0) {
      alert('Keranjang tidak boleh kosong')
      return
    }

    setLoading(true)
    try {
      const payload = {
        ...data,
        createdByEmail: userEmail,
        items: cart.map(item => ({
          stockItemId: item.stockItemId,
          quantity: item.quantity,
          weight: item.berat * item.quantity,
          stockItemCodeId: item.stockItemCodeId
        }))
      }

      const res = await fetch('/api/apps/casandra/stock-outbond', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      const result = await res.json()

      if (result.success) {
        alert('Stok keluar berhasil dibuat')
        router.push('/en/apps/casandra/stok/stok-keluar')
      } else {
        alert('Gagal membuat stok keluar: ' + result.error)
      }
    } catch (error) {
      console.error('Error submitting stock outbound:', error)
      alert('Terjadi kesalahan saat menyimpan stok keluar')
    } finally {
      setLoading(false)
    }
  }

  const { totalQuantity, totalWeight } = calculateTotals()

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant='h4' gutterBottom>
        Form Stok Keluar
      </Typography>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={3}>
              <Grid item xs={12} md={4}>
                <Controller
                  name='code'
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label='Kode Stok Keluar'
                      fullWidth
                      disabled
                      InputProps={{
                        endAdornment: generatingCode && <CircularProgress size={20} />
                      }}
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <Controller
                  name='date'
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      type='date'
                      label='Tanggal'
                      InputLabelProps={{ shrink: true }}
                      fullWidth
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <Controller
                  name='description'
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label='Keterangan'
                      fullWidth
                    />
                  )}
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Barcode Autocomplete */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant='h6' gutterBottom>
              Tambah Barang
            </Typography>
            <Grid container spacing={2} alignItems="flex-end">
              <Grid item xs={12}>
                <Autocomplete
                  options={searchResults}
                  getOptionLabel={(option) => 
                    `${option.barcode} - ${option.code} (${option.item_type.name})`
                  }
                  loading={searchingItem}
                  onInputChange={(_, value) => searchStockItems(value)}
                  onChange={(_, value) => {
                    if (value) {
                      addToCart(value)
                    }
                  }}
                  filterOptions={(x) => x} // Disable default filtering since we're doing it server-side
                  noOptionsText="Tidak ada barang ditemukan"
                  renderInput={(params) => (
                    <TextField
                      {...params}
                      label="Cari Barang by Barcode/Kode"
                      placeholder="Masukkan barcode atau kode barang..."
                      InputProps={{
                        ...params.InputProps,
                        endAdornment: (
                          <>
                            {searchingItem ? <CircularProgress color="inherit" size={20} /> : null}
                            {params.InputProps.endAdornment}
                          </>
                        )
                      }}
                    />
                  )}
                  renderOption={(props, option) => (
                    <li {...props}>
                      <Box>
                        <Typography variant="body1" fontWeight="bold">
                          {option.barcode} - {option.code}
                        </Typography>
                        <Typography variant="body2" color="textSecondary">
                          {option.item_type.name} • {option.kadar.code} • {Number(option.berat)}g
                        </Typography>
                      </Box>
                    </li>
                  )}
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        {/* Cart Items */}
        {cart.length > 0 && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant='h6' gutterBottom>
                Daftar Barang Keluar
              </Typography>
              <Box sx={{ mt: 2 }}>
                {cart.map(item => (
                  <CartItemCard
                    key={item.id}
                    item={item}
                    onUpdate={(field, value) => updateCartItem(item.id, field, value)}
                    onRemove={() => removeFromCart(item.id)}
                  />
                ))}
              </Box>

              {/* Total Summary */}
              <Box sx={{ mt: 3, p: 2, bgcolor: 'grey.100', borderRadius: 1 }}>
                <Typography variant='h6'>Total</Typography>
                <Typography>Total Quantity: {totalQuantity}</Typography>
                <Typography>Total Berat: {totalWeight.toLocaleString('id-ID')} gram</Typography>
                <Typography>Jumlah Barang: {cart.length} item</Typography>
              </Box>
            </CardContent>
          </Card>
        )}

        <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
          <Button 
            type='submit' 
            variant='contained' 
            disabled={loading || cart.length === 0}
            size='large'
          >
            {loading ? <CircularProgress size={20} /> : 'Simpan Stok Keluar'}
          </Button>
          <Button 
            type='button' 
            variant='outlined' 
            color='error'
            onClick={() => router.back()}
          >
            Batal
          </Button>
        </Box>
      </form>
    </Box>
  )
}

// Komponen untuk item dalam keranjang (tetap sama)
const CartItemCard = ({ 
  item, 
  onUpdate, 
  onRemove 
}: { 
  item: CartItem
  onUpdate: (field: string, value: any) => void
  onRemove: () => void
}) => {
  return (
    <Box sx={{ p: 2, border: '1px solid #ddd', borderRadius: 1, mb: 1 }}>
      <Grid container spacing={2} alignItems="center">
        <Grid item xs={12} md={3}>
          <Typography variant='subtitle2'>Barcode</Typography>
          <Typography>{item.barcode}</Typography>
        </Grid>
        <Grid item xs={12} md={2}>
          <Typography variant='subtitle2'>Kode</Typography>
          <Typography>{item.itemCode}</Typography>
        </Grid>
        <Grid item xs={12} md={2}>
          <Typography variant='subtitle2'>Jenis</Typography>
          <Typography>{item.itemType}</Typography>
        </Grid>
        <Grid item xs={12} md={1}>
          <Typography variant='subtitle2'>Kadar</Typography>
          <Typography>{item.kadar}</Typography>
        </Grid>
        <Grid item xs={12} md={1}>
          <Typography variant='subtitle2'>Berat (g)</Typography>
          <Typography>{item.berat}</Typography>
        </Grid>
        <Grid item xs={12} md={1}>
          <TextField
            type='number'
            label='Qty'
            value={item.quantity}
            onChange={(e) => onUpdate('quantity', parseInt(e.target.value) || 1)}
            fullWidth
            inputProps={{ min: 1 }}
          />
        </Grid>
        <Grid item xs={12} md={1}>
          <Typography variant='subtitle2'>Total Berat</Typography>
          <Typography>{(item.berat * item.quantity).toLocaleString('id-ID')}g</Typography>
        </Grid>
        <Grid item xs={12} md={1}>
          <IconButton 
            onClick={onRemove}
            color='error'
            size='small'
          >
            <i className='tabler-x' />
          </IconButton>
        </Grid>
      </Grid>
    </Box>
  )
}

export default AddStockOutboundForm
