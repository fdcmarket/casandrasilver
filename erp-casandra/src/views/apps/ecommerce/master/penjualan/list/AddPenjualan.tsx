'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useForm, Controller } from 'react-hook-form'
import {
  Button,
  TextField,
  MenuItem,
  Typography,
  Box,
  CircularProgress,
  Card,
  CardContent,
  Grid,
  Autocomplete,
  Chip,
  FormControl,
  InputLabel,
  Select,
  Divider,
  Alert
} from '@mui/material'
import { useRouter } from 'next/navigation'
import AddCustomerDrawer from '../../customers/AddCustomer'
import { number } from 'valibot'
import {QRScannerButton} from './QRScannerButton'

type Customer = {
  id: string
  name: string
  phone: string
  address?: string
  email?: string
  no_member?: string
}

type StockItem = {
  id: string
  code: string
  barcode: string
  berat: number
  item_type: { code: string; name: string }
  kadar: { code: string; rate: number; price: number }
  price: number
}

type PaymentType = {
  id: string
  code: string
  name: string
  isTransfer: boolean
}

type Bank = {
  id: string
  code: string
  name: string
  accountNo: string
  accountName: string
  paymentTypeId: string
}

type SaleForm = {
  code: string
  date: string
  customerId: string
  paymentTypeId: string
  bankId: string
  paidAmount: number
  paymentDate: string
}

type CartItem = {
  id: string
  stockItemId: string
  barcode: string
  itemCode: string
  itemType: string
  kadar: string
  berat: number
  price: number
  cutting_fee: number
  fee: number
  quantity: number
  subtotal: number
  discount_item: number
}

// Di dalam komponen AddSaleForm, ganti bagian Search Stock Item dengan:
const SearchStockItemSection = ({ 
  stockItems, 
  searchingItem, 
  searchStockItem, 
  addToCart 
}: { 
  stockItems: StockItem[]
  searchingItem: boolean
  searchStockItem: (search: string) => void
  addToCart: (item: StockItem) => void
}) => {
  const [scanError, setScanError] = useState<string | null>(null)

  const handleScanResult = (barcode: string) => {
    setScanError(null)
    
    // Cari item berdasarkan barcode yang di-scan
    const foundItem = stockItems.find(item => item.barcode === barcode)
    if (foundItem) {
      addToCart(foundItem)
    } else {
      // Jika tidak ditemukan di cache, cari via API
      searchStockItem(barcode)
      
      // Tampilkan pesan bahwa sedang mencari
      setScanError(`Barcode ${barcode} tidak ditemukan. Mencari...`)
      
      // Cek kembali setelah pencarian selesai (dengan timeout sederhana)
      setTimeout(() => {
        const foundAfterSearch = stockItems.find(item => item.barcode === barcode)
        if (foundAfterSearch) {
          addToCart(foundAfterSearch)
          setScanError(null)
        } else {
          setScanError(`Barcode ${barcode} tidak ditemukan dalam sistem.`)
        }
      }, 1000)
    }
  }

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant='h6' gutterBottom>
          Tambah Item
        </Typography>
        
        {/* Error message dari scan */}
        {scanError && (
          <Alert severity="error" sx={{ mb: 2 }} onClose={() => setScanError(null)}>
            {scanError}
          </Alert>
        )}

        <Grid container spacing={2} alignItems="flex-end">
          <Grid item xs={12} md={6}>
            <Autocomplete
              options={stockItems}
              getOptionLabel={(option) => `${option.barcode} - ${option.code} (${option.item_type.name})`}
              loading={searchingItem}
              onInputChange={(_, value) => {
                if (value) {
                  searchStockItem(value)
                }
              }}
              onChange={(_, value) => {
                if (value) {
                  addToCart(value)
                }
              }}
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
                    <Typography variant='body1'>
                      {option.barcode} - {option.code}
                    </Typography>
                    <Typography variant='body2' color='textSecondary'>
                      {option.item_type.name} • {option.kadar.code} • {Number(option.berat)}g • Rp {Number(option.price).toLocaleString()}
                    </Typography>
                  </Box>
                </li>
              )}
            />
          </Grid>
          
          {/* QR Scanner Section */}
          <Grid item xs={12} md={6}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', height: '100%' }}>
              <QRScannerButton onScanResult={handleScanResult} />
              <Typography variant='body2' color='textSecondary'>
              </Typography>
            </Box>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

const AddSaleForm = () => {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const router = useRouter()

  const [loading, setLoading] = useState(false)
  const [searchingCustomer, setSearchingCustomer] = useState(false)
  const [searchingItem, setSearchingItem] = useState(false)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [stockItems, setStockItems] = useState<StockItem[]>([])
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([])
  const [banks, setBanks] = useState<Bank[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [selectedPaymentType, setSelectedPaymentType] = useState<PaymentType | null>(null)
  const [addCustomerOpen, setAddCustomerOpen] = useState(false)

  const { control, handleSubmit, watch, setValue } = useForm<SaleForm>({
    defaultValues: {
      code: '',
      date: new Date().toISOString().split('T')[0],
      customerId: '',
      paymentTypeId: '',
      bankId: '',
      paidAmount: 0,
      paymentDate: new Date().toISOString().split('T')[0]
    }
  })

  // Watch form values
  const watchPaymentTypeId = watch('paymentTypeId')
  const watchPaidAmount = watch('paidAmount')

  // Fetch data on component mount
  useEffect(() => {
    fetchData()
  }, [])

  // Fetch payment types and banks when payment type changes
  useEffect(() => {
    if (watchPaymentTypeId) {
      const paymentType = paymentTypes.find(pt => pt.id === watchPaymentTypeId)
      setSelectedPaymentType(paymentType || null)
      
      if (paymentType?.isTransfer) {
        fetchBanksByPaymentType(watchPaymentTypeId)
      } else {
        setBanks([])
        setValue('bankId', '')
      }
    } else {
      setSelectedPaymentType(null)
      setBanks([])
      setValue('bankId', '')
    }
  }, [watchPaymentTypeId, paymentTypes])

  // Auto-set paidAmount when cart changes or payment type changes
  useEffect(() => {
    const { totalAfterDiscount } = calculateTotals()
    
    // Jika bukan transfer, otomatis set paidAmount sama dengan totalAfterDiscount
    if (selectedPaymentType && !selectedPaymentType.isTransfer) {
      setValue('paidAmount', totalAfterDiscount)
    }
    
    // Jika cart kosong, reset paidAmount
    if (cart.length === 0) {
      setValue('paidAmount', 0)
    }
  }, [cart, selectedPaymentType, setValue])

  const fetchData = async () => {
    setLoading(true)
    try {
      const [codeRes, paymentTypesRes] = await Promise.all([
        fetch('/api/apps/casandra/sale/generate-code'),
        fetch('/api/apps/casandra/master/jenis-pembayaran')
      ])

      const codeData = await codeRes.json()
      const paymentTypesData = await paymentTypesRes.json()

      if (codeData.success) setValue('code', codeData.code)
      if (paymentTypesData.success) setPaymentTypes(paymentTypesData.data)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchBanksByPaymentType = async (paymentTypeId: string) => {
    try {
      const res = await fetch(`/api/apps/casandra/master/bank?paymentTypeId=${paymentTypeId}`)
      const result = await res.json()
      
      if (result.success) {
        setBanks(result.data)
      }
    } catch (error) {
      console.error('Error fetching banks:', error)
    }
  }

  // Search customer by phone
  const searchCustomer = async (phone: string) => {
    if (phone.length < 3) return
    
    setSearchingCustomer(true)
    try {
      const res = await fetch(`/api/apps/casandra/customer/search?phone=${phone}&limit=5`)
      const result = await res.json()
      
      if (result.success) {
        setCustomers(result.data)
      }
    } catch (error) {
      console.error('Error searching customer:', error)
    } finally {
      setSearchingCustomer(false)
    }
  }

  // Search stock item by barcode
  const searchStockItem = async (search: string) => {
    if (search.length < 2) return
    
    setSearchingItem(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock/items/search?search=${search}&limit=10`)
      const result = await res.json()
      
      if (result.success) {
        setStockItems(result.data)
      }
    } catch (error) {
      console.error('Error searching stock items:', error)
    } finally {
      setSearchingItem(false)
    }
  }

  // Handle ketika customer berhasil ditambahkan
  const handleCustomerAdded = (newCustomer: Customer) => {
    setSelectedCustomer(newCustomer)
    setValue('customerId', newCustomer.id)
    setCustomers(prev => [newCustomer, ...prev])
    setAddCustomerOpen(false)
  }

  const addToCart = (stockItem: StockItem) => {
    const existingItem = cart.find(item => item.stockItemId === stockItem.id)
    
    if (existingItem) {
      setCart(prev => prev.map(item =>
        item.stockItemId === stockItem.id
          ? { 
              ...item, 
              quantity: item.quantity + 1, 
              subtotal: calculateSubtotal(item, item.quantity + 1, item.discount_item)
            }
          : item
      ))
    } else {
      const newItem: CartItem = {
        id: Date.now().toString(),
        stockItemId: stockItem.id,
        barcode: stockItem.barcode,
        itemCode: stockItem.code,
        itemType: stockItem.item_type.name,
        kadar: stockItem.kadar.code,
        berat: Number(stockItem.berat),
        price: Number(stockItem.price),
        cutting_fee: Number(stockItem.fee),
        fee: Number(stockItem.fee),
        quantity: 1,
        subtotal: Number(stockItem.price),
        discount_item: 0
      }
      setCart(prev => [...prev, newItem])
    }
  }

  // Fungsi untuk menghitung subtotal dengan diskon
  const calculateSubtotal = (item: CartItem, quantity?: number, discount?: number) => {
    const qty = quantity || item.quantity
    const disc = discount !== undefined ? discount : item.discount_item
    const harga = Number(item.price) || 0
    const berat = Number(item.berat) || 0
    const ongkos = Number(item.fee) || 0
    
    const subtotalSebelumDiskon = (harga * berat + ongkos) * qty
    const subtotalSetelahDiskon = subtotalSebelumDiskon - disc
    
    return Math.max(0, subtotalSetelahDiskon)
  }

  const updateCartItem = (id: string, field: string, value: any) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const updatedItem = { ...item, [field]: value }
        
        // Recalculate subtotal when relevant fields change
        if (['price', 'fee', 'cutting_fee', 'quantity', 'discount_item', 'berat'].includes(field)) {
          updatedItem.subtotal = calculateSubtotal(updatedItem)
        }
        
        return updatedItem
      }
      return item
    }))
  }

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id))
  }

  const calculateTotals = () => {
    const totalWeight = cart.reduce((sum, item) => sum + (Number(item.berat) * Number(item.quantity)), 0)
    
    // Total harga sebelum diskon item
    const totalPriceBeforeDiscount = cart.reduce((sum, item) => {
      const harga = Number(item.price) || 0
      const berat = Number(item.berat) || 0
      const ongkos = Number(item.fee) || 0
      const quantity = Number(item.quantity) || 0
      const subtotalSebelumDiskon = (harga * berat + ongkos) * quantity
      return sum + subtotalSebelumDiskon
    }, 0)
    
    // Total diskon dari semua item (dari discount_item)
    const totalDiscount = cart.reduce((sum, item) => sum + Number(item.discount_item || 0), 0)
    
    // Total harga setelah diskon item
    const totalAfterDiscount = Math.max(0, totalPriceBeforeDiscount - totalDiscount)
    
    const totalItems = cart.reduce((sum, item) => sum + Number(item.quantity), 0)
    
    const paidAmount = Number(watchPaidAmount) || 0
    const changeAmount = Math.max(0, paidAmount - totalAfterDiscount)

    return { 
      totalWeight: Number(totalWeight.toFixed(2)), 
      totalPrice: Number(totalPriceBeforeDiscount.toFixed(2)),
      totalDiscount: Number(totalDiscount.toFixed(2)),
      totalItems, 
      totalAfterDiscount: Number(totalAfterDiscount.toFixed(2)),
      changeAmount: Number(changeAmount.toFixed(2))
    }
  }

  const onSubmit = async (data: SaleForm) => {
    if (cart.length === 0) {
      alert('Keranjang tidak boleh kosong')
      return
    }

    // Validasi pembayaran
    if (data.paymentTypeId) {
      const paymentType = paymentTypes.find(pt => pt.id === data.paymentTypeId)
      if (paymentType?.isTransfer && !data.bankId) {
        alert('Bank harus dipilih untuk pembayaran transfer')
        return
      }
    }

    // Validasi jumlah bayar
    const { totalAfterDiscount } = calculateTotals()
    if (data.paidAmount < totalAfterDiscount) {
      alert(`Jumlah bayar (Rp ${data.paidAmount.toLocaleString('id-ID')}) kurang dari total yang harus dibayar (Rp ${totalAfterDiscount.toLocaleString('id-ID')})`)
      return
    }

    try {
      const payload = {
        ...data,
        createdByEmail: userEmail,
        customerId: selectedCustomer?.id,
        items: cart.map(item => ({
          stockItemId: item.stockItemId,
          quantity: item.quantity,
          price: item.price,
          cutting_fee: item.cutting_fee,
          discount: item.discount_item
        }))
      }

      const res = await fetch('/api/apps/casandra/sale', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      const result = await res.json()

      if (result.success) {
        alert('Penjualan berhasil dibuat')
        router.push('/en/apps/casandra/transaksi/penjualan')
      } else {
        alert('Gagal membuat penjualan: ' + result.error)
      }
    } catch (error) {
      console.error('Error submitting sale:', error)
      alert('Terjadi kesalahan saat menyimpan penjualan')
    }
  }

  if (loading) {
    return (
      <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    )
  }

  const { 
    totalWeight, 
    totalPrice, 
    totalDiscount,
    totalItems, 
    totalAfterDiscount, 
    changeAmount 
  } = calculateTotals()

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant='h4' gutterBottom>
        Form Input Penjualan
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
                      label='No Faktur'
                      fullWidth
                      disabled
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
                {/* Field discount dihapus karena diskon sekarang hanya dari cart items */}
              </Grid>
              
              {/* Customer Search */}
              <Grid item xs={12}>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                  <Autocomplete
                    options={customers}
                    getOptionLabel={(option) => `${option.phone} - ${option.name}`}
                    loading={searchingCustomer}
                    onInputChange={(_, value) => searchCustomer(value)}
                    onChange={(_, value) => {
                      setSelectedCustomer(value)
                      setValue('customerId', value?.id || '')
                    }}
                    sx={{ flex: 1 }}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        label="Cari Customer by No. Telepon"
                        placeholder="Masukkan nomor telepon..."
                        InputProps={{
                          ...params.InputProps,
                          endAdornment: (
                            <>
                              {searchingCustomer ? <CircularProgress color="inherit" size={20} /> : null}
                              {params.InputProps.endAdornment}
                            </>
                          )
                        }}
                      />
                    )}
                    renderOption={(props, option) => (
                      <li {...props}>
                        <Box>
                          <Typography variant='body1'>{option.name}</Typography>
                          <Typography variant='body2' color='textSecondary'>
                            {option.phone} {option.no_member && `• Member: ${option.no_member}`}
                          </Typography>
                        </Box>
                      </li>
                    )}
                  />
                  <Button
                    variant="outlined"
                    onClick={() => setAddCustomerOpen(true)}
                    sx={{ minWidth: 'auto', px: 3, height: '56px' }}
                    title="Tambah Customer Baru"
                  >
                    <i className='tabler-plus' />
                  </Button>
                </Box>
              </Grid>

              {/* Selected Customer Info */}
              {selectedCustomer && (
                <Grid item xs={12}>
                  <Box sx={{ p: 2, bgcolor: 'success.light', borderRadius: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box>
                        <Typography variant='subtitle1' color='success.dark' fontWeight="bold">
                          {selectedCustomer.name}
                        </Typography>
                        <Typography variant='body2' color='success.dark'>
                          Telp: {selectedCustomer.phone} 
                          {selectedCustomer.no_member && ` • Member: ${selectedCustomer.no_member}`}
                          {selectedCustomer.email && ` • Email: ${selectedCustomer.email}`}
                        </Typography>
                        {selectedCustomer.address && (
                          <Typography variant='body2' color='success.dark'>
                            Alamat: {selectedCustomer.address}
                          </Typography>
                        )}
                      </Box>
                      <Chip 
                        label="Customer Terpilih" 
                        color="success" 
                        variant="filled"
                        size="small"
                      />
                    </Box>
                  </Box>
                </Grid>
              )}

              {/* Info jika belum pilih customer */}
              {!selectedCustomer && (
                <Grid item xs={12}>
                  <Box sx={{ p: 2, bgcolor: 'warning.light', borderRadius: 1 }}>
                    <Typography variant='body2' color='warning.dark'>
                      <strong>Opsional:</strong> Pilih customer atau tambahkan customer baru untuk mencatat data pembeli.
                    </Typography>
                  </Box>
                </Grid>
              )}
            </Grid>
          </CardContent>
        </Card>

        {/* Search Stock Item */}
        <SearchStockItemSection 
          stockItems={stockItems}
          searchingItem={searchingItem}
          searchStockItem={searchStockItem}
          addToCart={addToCart}
        />

        {/* Cart Items */}
        {cart.length > 0 && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant='h6' gutterBottom>
                Keranjang ({cart.length} item)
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
                <Typography>Berat: {totalWeight.toLocaleString('id-ID')}g</Typography>
                <Typography>Harga: Rp {totalPrice.toLocaleString('id-ID')}</Typography>
                <Typography>Diskon: Rp {totalDiscount.toLocaleString('id-ID')}</Typography>
                <Typography variant='h6' sx={{ mt: 1 }}>
                  Bayar: Rp {totalAfterDiscount.toLocaleString('id-ID')}
                </Typography>
                {watchPaidAmount > 0 && (
                  <>
                    <Typography>Dibayar: Rp {Number(watchPaidAmount).toLocaleString('id-ID')}</Typography>
                    <Typography>Kembali: Rp {changeAmount.toLocaleString('id-ID')}</Typography>
                  </>
                )}
                <Typography>Barang: {totalItems} item</Typography>
              </Box>
            </CardContent>
          </Card>
        )}

        {/* Payment Section */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant='h6' gutterBottom>
              Informasi Pembayaran
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} md={4}>
                <Controller
                  name='paymentTypeId'
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth>
                      <InputLabel>Jenis Pembayaran</InputLabel>
                      <Select
                        {...field}
                        label="Jenis Pembayaran"
                      >
                        <MenuItem value="">Pilih Jenis Pembayaran</MenuItem>
                        {paymentTypes.map((type) => (
                          <MenuItem key={type.id} value={type.id}>
                            {type.name}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  )}
                />
              </Grid>

              {selectedPaymentType?.isTransfer && (
                <Grid item xs={12} md={4}>
                  <Controller
                    name='bankId'
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Bank</InputLabel>
                        <Select
                          {...field}
                          label="Bank"
                        >
                          <MenuItem value="">Pilih Bank</MenuItem>
                          {banks.map((bank) => (
                            <MenuItem key={bank.id} value={bank.id}>
                              {bank.name} - {bank.accountNo} ({bank.accountName})
                            </MenuItem>
                          ))}
                        </Select>
                      </FormControl>
                    )}
                  />
                </Grid>
              )}

              <Grid item xs={12} md={4}>
                <Controller
                  name='paidAmount'
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      type='number'
                      label='Jumlah Bayar (Rp)'
                      fullWidth
                      inputProps={{ min: 0 }}
                      // Otomatis terisi untuk non-transfer, editable untuk transfer
                      value={
                        selectedPaymentType && !selectedPaymentType.isTransfer
                          ? totalAfterDiscount
                          : field.value
                      }
                      disabled={selectedPaymentType && !selectedPaymentType.isTransfer}
                      onChange={(e) => {
                        const value = Number(e.target.value) || 0
                        field.onChange(value)
                        if (value > 0) {
                          setValue('paymentDate', new Date().toISOString().split('T')[0])
                        }
                      }}
                      helperText={
                        selectedPaymentType && !selectedPaymentType.isTransfer 
                          ? "Otomatis terisi sesuai total" 
                          : "Masukkan jumlah pembayaran"
                      }
                    />
                  )}
                />
              </Grid>

              {watchPaidAmount > 0 && (
                <>
                  <Grid item xs={12} md={4}>
                    <Controller
                      name='paymentDate'
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          type='date'
                          label='Tanggal Pembayaran'
                          InputLabelProps={{ shrink: true }}
                          fullWidth
                        />
                      )}
                    />
                  </Grid>
                  
                  <Grid item xs={12}>
                    <Box sx={{ p: 2, bgcolor: 'info.light', borderRadius: 1 }}>
                      <Typography variant='body2' color='info.dark'>
                        <strong>Informasi Pembayaran:</strong><br />
                        Total Bayar: Rp {totalAfterDiscount.toLocaleString('id-ID')}<br />
                        Jumlah Bayar: Rp {Number(watchPaidAmount).toLocaleString('id-ID')}<br />
                        Kembalian: Rp {changeAmount.toLocaleString('id-ID')}
                      </Typography>
                    </Box>
                  </Grid>
                </>
              )}
            </Grid>
          </CardContent>
        </Card>

        <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
          <Button 
            type='submit' 
            variant='contained' 
            disabled={cart.length === 0}
            size='large'
          >
            Simpan Penjualan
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

      {/* Add Customer Drawer */}
      <AddCustomerDrawer
        open={addCustomerOpen}
        handleClose={() => setAddCustomerOpen(false)}
        onSuccess={handleCustomerAdded}
      />
    </Box>
  )
}

// Komponen CartItemCard dengan quantity tidak bisa diedit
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
        <Grid item xs={12} md={2}>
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
          <Typography variant='subtitle2'>Berat</Typography>
          <Typography>{item.berat}</Typography>
        </Grid>
        <Grid item xs={12} md={1}>
          <Typography variant='subtitle2'>Harga</Typography>
          <Typography>Rp {item.price.toLocaleString('id-ID')}</Typography>
        </Grid>
        <Grid item xs={12} md={1}>
          <Typography variant='subtitle2'>Ongkos</Typography>
          <Typography>Rp {item.fee.toLocaleString('id-ID')}</Typography>
        </Grid>
        <Grid item xs={12} md={1}>
          <TextField
            type='number'
            label='Qty'
            value={item.quantity}
            onChange={(e) => onUpdate('quantity', parseInt(e.target.value) || 1)}
            fullWidth
            inputProps={{ min: 1 }}
            disabled // Quantity tidak bisa diedit
          />
        </Grid>
        <Grid item xs={12} md={1}>
          <TextField
            type='number'
            label='Diskon (Rp)'
            value={item.discount_item}
            onChange={(e) => onUpdate('discount_item', parseInt(e.target.value) || 0)}
            fullWidth
            inputProps={{ min: 0 }}
          />
        </Grid>
        <Grid item xs={12} md={1}>
          <Typography variant='subtitle2'>Subtotal</Typography>
          <Typography>Rp {item.subtotal.toLocaleString('id-ID')}</Typography>
        </Grid>
        <Grid item xs={12} md={1}>
          <Button 
            variant='outlined' 
            color='error' 
            onClick={onRemove}
            size='small'
          >
            Hapus
          </Button>
        </Grid>
      </Grid>
    </Box>
  )
}

export default AddSaleForm