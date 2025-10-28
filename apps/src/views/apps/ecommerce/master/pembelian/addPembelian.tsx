'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useForm, Controller, FormProvider } from 'react-hook-form'
import { useFormContext } from 'react-hook-form'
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
  Divider
} from '@mui/material'

import AddJenisBarangDrawer from './AddJenisBarang'

// ========== TYPE DEFINITIONS ==========
type PurchaseType = { id: string; code: string; name: string }
type ItemType = { id: string; code: string; name: string }
type Supplier = { id: string; name: string }
type PaymentType = { id: string; code: string; name: string; isTransfer: boolean }
type BankType = { id: string; code: string; name: string; accountNo: string; accountName: string }

type PurchaseForm = {
  code: string
  date: string
  purchaseTypeId: string
  supplierId: string
  description: string
  paymentTypeId: string
  bankId: string
  paidAmount: number
  paymentDate: string
}

type CartItem = {
  id: string
  itemTypeId: string
  weight: number
  quantity: number
  potongan: number
  price: number
  subtotal: number
  fakturCode?: string
  barcode?: string
  isFromPBK?: boolean
  type?: ItemType
  name?: string  
}

// ========== SUB-COMPONENTS ==========

// Komponen untuk form PBB
const PBBItemForm = ({ itemTypes, onAddToCart, onRefreshItemTypes }: { 
  itemTypes: ItemType[]; 
  onAddToCart: (item: any) => void;
  onRefreshItemTypes: () => void;
}) => {
  const [formData, setFormData] = useState({
    itemTypeId: '',
    weight: 0,
    quantity: 1,
    potongan: 0,
    price: 0
  })

  const { setValue } = useFormContext()
  const [addItemTypeOpen, setAddItemTypeOpen] = useState(false)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onAddToCart(formData)
    setFormData({
      itemTypeId: '',
      weight: 0,
      quantity: 1,
      potongan: 0,
      price: 0
    })
  }

  const handleAddItemType = () => {
    setAddItemTypeOpen(true)
  }

  const handleItemTypeAdded = async (newItemType: ItemType) => {
    if (onRefreshItemTypes) {
      await onRefreshItemTypes()
    }
    setValue('item_type_id', newItemType.id)
    setAddItemTypeOpen(false)
  }

  return (
    <>
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant='h6' gutterBottom>
            Tambah Item (PBB - Pembelian Barang Baru)
          </Typography>
          <Grid container spacing={2} alignItems="flex-end">
            <Grid item xs={12} md={3}>
              <Box sx={{ display: 'flex', gap: 1 }}>
                <TextField
                  select
                  label='Jenis Barang'
                  value={formData.itemTypeId}
                  onChange={(e) => setFormData(prev => ({ ...prev, itemTypeId: e.target.value }))}
                  fullWidth
                >
                  <MenuItem value=''>Pilih Jenis Barang</MenuItem>
                  {itemTypes.map(type => (
                    <MenuItem key={type.id} value={type.id}>
                      {type.code} - {type.name}
                    </MenuItem>
                  ))}
                </TextField>
                <Button
                  variant="outlined"
                  onClick={handleAddItemType}
                  sx={{ minWidth: 'auto', px: 2 }}
                  title="Tambah Jenis Barang Baru"
                >
                  <i className='tabler-plus' />
                </Button>
              </Box>
            </Grid>
            <Grid item xs={12} md={2}>
              <TextField
                type='number'
                label='Berat (gram)'
                value={formData.weight}
                onChange={(e) => setFormData(prev => ({ ...prev, weight: parseFloat(e.target.value) || 0 }))}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} md={2}>
              <TextField
                type='number'
                label='Jumlah'
                value={formData.quantity}
                onChange={(e) => setFormData(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} md={2}>
              <TextField
                type='number'
                label='Potongan'
                value={formData.potongan}
                onChange={(e) => setFormData(prev => ({ ...prev, potongan: parseFloat(e.target.value) || 0 }))}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} md={2}>
              <TextField
                type='number'
                label='Harga'
                value={formData.price}
                onChange={(e) => setFormData(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                fullWidth
              />
            </Grid>
            <Grid item xs={12} md={1}>
              <Button variant='contained' onClick={handleSubmit} sx={{ mt: 1 }}>
                Tambah
              </Button>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      <AddJenisBarangDrawer
        open={addItemTypeOpen}
        handleClose={() => setAddItemTypeOpen(false)}
        onSuccess={handleItemTypeAdded}
      />
    </>
  )
}

// Komponen untuk form PBK
const PBKItemForm = ({ onAddToCart }: { onAddToCart: (item: any) => void }) => {
  const [formData, setFormData] = useState({
    fakturCode: '',
    barcode: '',
    itemTypeId: '',
    weight: 0,
    quantity: 1,
    potongan: 0,
    price: 0
  })

  const [saleOptions, setSaleOptions] = useState<any[]>([])
  const [barcodeOptions, setBarcodeOptions] = useState<any[]>([])
  const [loadingSale, setLoadingSale] = useState(false)
  const [loadingBarcode, setLoadingBarcode] = useState(false)
  const [selectedSale, setSelectedSale] = useState<any>(null)
  const [selectedItem, setSelectedItem] = useState<any>(null)

  const fetchSaleOptions = async (search: string) => {
    if (search.length < 2) return
    
    setLoadingSale(true)
    try {
      const res = await fetch(`/api/apps/casandra/sale/list?page=1&limit=10&search=${search}`)
      const result = await res.json()
      
      if (result.success) {
        setSaleOptions(result.data)
      }
    } catch (error) {
      console.error('Error fetching sale options:', error)
    } finally {
      setLoadingSale(false)
    }
  }

  const handleSaleSelect = (saleCode: string) => {
    const selected = saleOptions.find(sale => sale.code === saleCode)
    if (selected) {
      setSelectedSale(selected)
      setFormData(prev => ({ ...prev, fakturCode: selected.code }))
      
      const barcodes = selected.saleItems.map((saleItem: any) => ({
        barcode: saleItem.items.barcode,
        itemId: saleItem.items.id,
        weight: saleItem.items.weight,
        typeName: saleItem.items.stockItem?.item_type?.name || 'Unknown',
        stockItemCode: saleItem.items.stockItem?.code,
        price: saleItem.price
      }))
      
      setBarcodeOptions(barcodes)
    }
  }

  const handleBarcodeSelect = (barcode: string) => {
    const selected = barcodeOptions.find(item => item.barcode === barcode)
    if (selected) {
      setSelectedItem(selected)
      setFormData(prev => ({
        ...prev,
        barcode: selected.barcode,
        itemTypeId: selected.itemId,
        weight: selected.weight ? Number(selected.weight) : 0,
        price: selected.price ? Number(selected.price) : 0
      }))
    }
  }

  const handleAddToCart = () => {
    if (!formData.fakturCode) {
      alert('Kode faktur harus diisi')
      return
    }

    if (!formData.barcode) {
      alert('Barcode harus diisi')
      return
    }

    const itemData = {
      ...formData,
      fakturCode: formData.fakturCode,
      barcode: formData.barcode,
      subtotal: (formData.price * formData.quantity) - formData.potongan,
      isFromPBK: true,
      name: selectedItem?.typeName || 'Barang Konsumen'
    }

    onAddToCart(itemData)
    
    setFormData(prev => ({
      fakturCode: prev.fakturCode,
      barcode: '',
      itemTypeId: '',
      weight: 0,
      quantity: 1,
      potongan: 0,
      price: 0
    }))
    setSelectedItem(null)
  }

  return (
    <Card sx={{ mb: 3 }}>
      <CardContent>
        <Typography variant='h6' gutterBottom>
          Form PBK (Pembelian Barang Konsumen)
        </Typography>

        <Box sx={{ mt: 2 }}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <Autocomplete
                options={saleOptions}
                getOptionLabel={(option) => `${option.code} - ${option.customer?.name || 'Unknown'} (${new Date(option.date).toLocaleDateString('id-ID')})`}
                loading={loadingSale}
                onInputChange={(_, value) => fetchSaleOptions(value)}
                onChange={(_, value) => handleSaleSelect(value?.code || '')}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Cari No. Faktur Penjualan"
                    placeholder="Masukkan kode faktur..."
                    required
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {loadingSale ? <CircularProgress color="inherit" size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      )
                    }}
                  />
                )}
              />
            </Grid>

            {selectedSale && (
              <Grid item xs={12}>
                <Card variant="outlined" sx={{ p: 2, bgcolor: 'success.light' }}>
                  <Typography variant="subtitle2" fontWeight="bold">
                    Info Faktur Terpilih:
                  </Typography>
                  <Typography>
                    No. Faktur: <strong>{selectedSale.code}</strong> | 
                    Customer: <strong>{selectedSale.customer?.name}</strong> | 
                    Tanggal: <strong>{new Date(selectedSale.date).toLocaleDateString('id-ID')}</strong> | 
                    Total Item: <strong>{selectedSale.totalItems}</strong>
                  </Typography>
                </Card>
              </Grid>
            )}

            <Grid item xs={12} md={4}>
              <Autocomplete
                options={barcodeOptions}
                getOptionLabel={(option) => `${option.barcode} - ${option.typeName} (${option.stockItemCode})`}
                loading={loadingBarcode}
                disabled={!selectedSale}
                onChange={(_, value) => handleBarcodeSelect(value?.barcode || '')}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Pilih Barcode dari Faktur"
                    placeholder={selectedSale ? "Pilih barcode..." : "Pilih faktur terlebih dahulu"}
                    required
                    InputProps={{
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {loadingBarcode ? <CircularProgress color="inherit" size={20} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      )
                    }}
                  />
                )}
              />
            </Grid>

            {selectedItem && (
              <Grid item xs={12}>
                <Card variant="outlined" sx={{ p: 2, bgcolor: 'info.light' }}>
                  <Typography variant="subtitle2" fontWeight="bold">Info Barang Terpilih:</Typography>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={3}>
                      <Typography><strong>Barcode:</strong> {selectedItem.barcode}</Typography>
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <Typography><strong>Jenis:</strong> {selectedItem.typeName}</Typography>
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <Typography><strong>Kode Stock:</strong> {selectedItem.stockItemCode}</Typography>
                    </Grid>
                    <Grid item xs={12} md={3}>
                      <Typography><strong>Berat:</strong> {selectedItem.weight} gram</Typography>
                    </Grid>
                  </Grid>
                </Card>
              </Grid>
            )}

            <Grid item xs={12} md={2}>
              <TextField
                type="number"
                label="Jumlah"
                value={formData.quantity}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  quantity: Math.max(1, parseInt(e.target.value) || 1) 
                }))}
                fullWidth
                inputProps={{ min: 1 }}
              />
            </Grid>

            <Grid item xs={12} md={2}>
              <TextField
                type="number"
                label="Potongan (Rp)"
                value={formData.potongan}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  potongan: Math.max(0, parseFloat(e.target.value) || 0) 
                }))}
                fullWidth
                inputProps={{ min: 0 }}
              />
            </Grid>

            <Grid item xs={12} md={2}>
              <TextField
                type="number"
                label="Harga Beli (Rp)"
                value={formData.price}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  price: Math.max(0, parseFloat(e.target.value) || 0) 
                }))}
                fullWidth
                inputProps={{ min: 0 }}
                required
              />
            </Grid>

            <Grid item xs={12} md={2}>
              <TextField
                type="number"
                label="Berat (gram)"
                value={formData.weight}
                onChange={(e) => setFormData(prev => ({ 
                  ...prev, 
                  weight: Math.max(0, parseFloat(e.target.value) || 0) 
                }))}
                fullWidth
                inputProps={{ min: 0, step: "0.01" }}
                required
              />
            </Grid>

            <Grid item xs={12} md={2}>
              <Button 
                type="button"
                variant="contained" 
                fullWidth
                sx={{ height: '100%' }}
                disabled={!formData.barcode || !formData.fakturCode}
                onClick={handleAddToCart}
              >
                Tambah ke Keranjang
              </Button>
            </Grid>
          </Grid>
        </Box>

        <Box sx={{ mt: 2, p: 2, bgcolor: 'warning.light', borderRadius: 1 }}>
          <Typography variant="body2">
            <strong>Catatan PBK:</strong> 
            <ul style={{ margin: '4px 0', paddingLeft: '20px' }}>
              <li>Pilih faktur penjualan terlebih dahulu untuk melihat daftar barcode</li>
              <li>Barcode yang tersedia adalah barang yang sebelumnya dijual ke konsumen</li>
              <li>Harga dan berat dapat disesuaikan sesuai kesepakatan dengan konsumen</li>
            </ul>
          </Typography>
        </Box>
      </CardContent>
    </Card>
  )
}

// Komponen untuk form PBR
const PBRItemForm = PBBItemForm

// ========== MAIN COMPONENT ==========
const AddPurchaseDrawer = () => {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  
  // State management
  const [purchaseTypes, setPurchaseTypes] = useState<PurchaseType[]>([])
  const [itemTypes, setItemTypes] = useState<ItemType[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([])
  const [banks, setBanks] = useState<BankType[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(false)
  const [selectedPurchaseType, setSelectedPurchaseType] = useState('')
  const [selectedPaymentType, setSelectedPaymentType] = useState<PaymentType | null>(null)

  // Form setup
  const methods = useForm<PurchaseForm>({
    defaultValues: {
      code: '',
      date: new Date().toISOString().split('T')[0],
      purchaseTypeId: '',
      supplierId: '',
      description: '',
      paymentTypeId: '',
      bankId: '',
      paidAmount: 0,
      paymentDate: new Date().toISOString().split('T')[0]
    }
  })

  const { control, handleSubmit, watch, setValue } = methods
  const purchaseTypeId = watch('purchaseTypeId')
  const paymentTypeId = watch('paymentTypeId')
  const paidAmount = watch('paidAmount')

  // Data fetching
  const fetchData = async () => {
    setLoading(true)
    try {
      const [purchaseTypesRes, itemTypesRes, suppliersRes, codeRes, paymentTypesRes] = await Promise.all([
        fetch('/api/apps/casandra/master/master-jenis-pembelian-barang'),
        fetch('/api/apps/casandra/master/jenis-barang'),
        fetch('/api/apps/casandra/master/supplier'),
        fetch('/api/apps/casandra/purchase/generate-code'),
        fetch('/api/apps/casandra/master/jenis-pembayaran')
      ])

      const purchaseData = await purchaseTypesRes.json()
      const itemData = await itemTypesRes.json()
      const supplierData = await suppliersRes.json()
      const codeData = await codeRes.json()
      const paymentTypesData = await paymentTypesRes.json()

      if (purchaseData.success) setPurchaseTypes(purchaseData.data)
      if (itemData.success) setItemTypes(itemData.data)
      if (supplierData.success) setSuppliers(supplierData.data)
      if (codeData.success) setValue('code', codeData.code)
      if (paymentTypesData.success) setPaymentTypes(paymentTypesData.data)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchBanks = async (paymentTypeId: string) => {
    if (!paymentTypeId) {
      setBanks([])
      return
    }

    try {
      const paymentType = paymentTypes.find(type => type.id === paymentTypeId)
      if (paymentType?.isTransfer) {
        const res = await fetch(`/api/apps/casandra/master/bank?paymentTypeId=${paymentTypeId}`)
        const result = await res.json()
        if (result.success) {
          setBanks(result.data)
        }
      } else {
        setBanks([])
      }
    } catch (error) {
      console.error('Error fetching banks:', error)
      setBanks([])
    }
  }

  const fetchDataItemTypes = async () => {
    try {
      const res = await fetch('/api/apps/casandra/master/jenis-barang')
      const result = await res.json()
      if (result.success) setItemTypes(result.data)
    } catch (error) {
      console.error('Error refreshing item types:', error)
    }
  }

  // Effects
  useEffect(() => {
    fetchData()
  }, [])

  useEffect(() => {
    if (purchaseTypeId) {
      const selectedType = purchaseTypes.find(type => type.id === purchaseTypeId)
      setSelectedPurchaseType(selectedType?.code || '')
    } else {
      setSelectedPurchaseType('')
    }
  }, [purchaseTypeId, purchaseTypes])

  useEffect(() => {
    if (paymentTypeId) {
      fetchBanks(paymentTypeId)
      const selected = paymentTypes.find(type => type.id === paymentTypeId)
      setSelectedPaymentType(selected || null)
      
      if (selected && !selected.isTransfer) {
        setValue('bankId', '')
      }
    } else {
      setBanks([])
      setSelectedPaymentType(null)
    }
  }, [paymentTypeId, paymentTypes])

  // Cart management
  const addToCart = (item: Partial<CartItem> & { itemTypeId: string; name?: string }) => {
    const itemType = itemTypes.find(it => it.id === item.itemTypeId)
    const quantity = item.quantity ?? 1
    const price = item.price ?? 0
    const potongan = item.potongan ?? 0
    const subtotal = (price * item.weight * quantity) - potongan

    const newItem: CartItem = {
      id: Date.now().toString(),
      itemTypeId: item.itemTypeId,
      weight: item.weight ?? 0,
      quantity,
      potongan,
      price,
      subtotal,
      fakturCode: item.fakturCode,
      barcode: item.barcode,
      isFromPBK: item.isFromPBK,
      type: itemType ? { ...itemType } : undefined,
      name: item.name ?? itemType?.name ?? ''
    }

    setCart(prev => [...prev, newItem])
  }

  const removeFromCart = (id: string) => {
    setCart(prev => prev.filter(item => item.id !== id))
  }

  const calculateTotals = () => {
    const totalWeight = cart.reduce((sum, item) => sum + (Number(item.weight) * Number(item.quantity)), 0)
    const totalHargaBarang = cart.reduce((sum, item) => {
      const harga = Number(item.price) || 0
      const berat = Number(item.weight) || 0
      const quantity = Number(item.quantity) || 0
      return sum + (harga * berat * quantity)
    }, 0)
    const totalPotongan = cart.reduce((sum, item) => sum + Number(item.potongan || 0), 0)
    const totalAkhir = Math.max(0, totalHargaBarang - totalPotongan)
    const totalItems = cart.reduce((sum, item) => sum + Number(item.quantity), 0)

    return { 
      totalWeight: Number(totalWeight.toFixed(2)), 
      totalHargaBarang: Number(totalHargaBarang.toFixed(2)),
      totalPotongan: Number(totalPotongan.toFixed(2)),
      totalAkhir: Number(totalAkhir.toFixed(2)),
      totalItems 
    }
  }

  // Form submission
  const onSubmit = async (data: PurchaseForm) => {
    if (cart.length === 0) {
      alert('Keranjang tidak boleh kosong')
      return
    }

    try {
      const payload = {
        ...data,
        createdByEmail: userEmail,
        items: cart.map(item => ({
          itemTypeId: item.itemTypeId,
          weight: item.weight,
          quantity: item.quantity,
          potongan: item.potongan,
          price: item.price,
          faktur: item?.fakturCode,
          barcode: item?.barcode,
        })),
        paymentTypeId: data.paymentTypeId || null,
        bankId: data.bankId || null,
        paidAmount: data.paidAmount ? parseFloat(data.paidAmount.toString()) : null,
        paymentDate: data.paymentDate || null
      }

      const res = await fetch('/api/apps/casandra/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      const result = await res.json()

      if (result.success) {
        alert('Pembelian berhasil dibuat')
        setCart([])
        setValue('paymentTypeId', '')
        setValue('bankId', '')
        setValue('paidAmount', 0)
        setValue('paymentDate', new Date().toISOString().split('T')[0])
        fetchData()
      } else {
        alert('Gagal membuat pembelian: ' + result.error)
      }
    } catch (error) {
      console.error('Error submitting purchase:', error)
      alert('Terjadi kesalahan saat menyimpan pembelian')
    }
  }

  if (loading) {
    return (
      <Box sx={{ p: 4, display: 'flex', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    )
  }

  const { totalItems, totalWeight, totalHargaBarang, totalPotongan, totalAkhir } = calculateTotals()

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant='h4' gutterBottom>
        Form Input Pembelian
      </Typography>
      
      <FormProvider {...methods}>
        <form onSubmit={handleSubmit(onSubmit)}>
          
          {/* SECTION 1: Data Utama Pembelian */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant='h6' gutterBottom>
                Data Utama Pembelian
              </Typography>
              <Grid container spacing={3}>
                <Grid item xs={12} md={6}>
                  <Controller
                    name='code'
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        label='Kode Pembelian'
                        fullWidth
                        disabled
                      />
                    )}
                  />
                </Grid>
                <Grid item xs={12} md={6}>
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
                <Grid item xs={12} md={6}>
                  <Controller
                    name='purchaseTypeId'
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        select
                        label='Jenis Pembelian'
                        fullWidth
                      >
                        <MenuItem value=''>Pilih Jenis Pembelian</MenuItem>
                        {purchaseTypes.map(type => (
                          <MenuItem key={type.id} value={type.id}>
                            {type.code} - {type.name}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* SECTION 2: Informasi Pembayaran */}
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
                      <TextField
                        {...field}
                        select
                        label='Jenis Pembayaran'
                        fullWidth
                      >
                        <MenuItem value=''>Pilih Jenis Pembayaran</MenuItem>
                        {paymentTypes.map(type => (
                          <MenuItem key={type.id} value={type.id}>
                            {type.name} {type.isTransfer ? '(Transfer)' : ''}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  />
                </Grid>

                {selectedPaymentType?.isTransfer && (
                  <Grid item xs={12} md={4}>
                    <Controller
                      name='bankId'
                      control={control}
                      render={({ field }) => (
                        <TextField
                          {...field}
                          select
                          label='Bank'
                          fullWidth
                          required={selectedPaymentType?.isTransfer}
                        >
                          <MenuItem value=''>Pilih Bank</MenuItem>
                          {banks.map(bank => (
                            <MenuItem key={bank.id} value={bank.id}>
                              {bank.name} - {bank.accountNo} ({bank.accountName})
                            </MenuItem>
                          ))}
                        </TextField>
                      )}
                    />
                  </Grid>
                )}

                <Grid item xs={12} md={2}>
                  <Controller
                    name='paidAmount'
                    control={control}
                    render={({ field }) => (
                      <TextField
                        {...field}
                        type='number'
                        label='Jumlah Dibayar'
                        fullWidth
                        value={field.value || ''}
                        onChange={(e) => field.onChange(e.target.value === '' ? '' : parseFloat(e.target.value))}
                        InputProps={{
                          startAdornment: <Typography sx={{ mr: 1 }}>Rp</Typography>,
                        }}
                      />
                    )}
                  />
                </Grid>

                <Grid item xs={12} md={2}>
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
                        value={field.value || new Date().toISOString().split('T')[0]}
                      />
                    )}
                  />
                </Grid>
              </Grid>

              {cart.length > 0 && (
                <Box sx={{ mt: 2, p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                  <Typography variant='body2' color='text.secondary'>
                    Total Pembelian: <strong>Rp {totalAkhir.toLocaleString()}</strong>
                  </Typography>
                  {paidAmount && (
                    <Typography 
                      variant='body2' 
                      color={paidAmount >= totalAkhir ? 'success.main' : 'warning.main'}
                    >
                      Jumlah Dibayar: <strong>Rp {parseFloat(paidAmount.toString() || '0').toLocaleString()}</strong>
                      {paidAmount < totalAkhir && (
                        <span> (Kurang: Rp {(totalAkhir - parseFloat(paidAmount.toString() || '0')).toLocaleString()})</span>
                      )}
                    </Typography>
                  )}
                </Box>
              )}
            </CardContent>
          </Card>

          {/* SECTION 3: Form Input Item Berdasarkan Jenis Pembelian */}
          {selectedPurchaseType === 'PBB' && (
            <PBBItemForm 
              itemTypes={itemTypes}
              onAddToCart={addToCart}
              onRefreshItemTypes={fetchDataItemTypes}
            />
          )}

          {selectedPurchaseType === 'PBK' && (
            <PBKItemForm onAddToCart={addToCart} />
          )}

          {selectedPurchaseType === 'PBL' && (
            <PBRItemForm itemTypes={itemTypes} onAddToCart={addToCart} />
          )}

          {/* SECTION 4: Keranjang Pembelian */}
          {cart.length > 0 && (
            <Card sx={{ mt: 3 }}>
              <CardContent>
                <Typography variant="h6" fontWeight="bold" gutterBottom>
                  🛒 Keranjang Pembelian
                </Typography>

                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 2 }}>
                  {cart.map(item => (
                    <Card
                      key={item.id}
                      variant="outlined"
                      sx={{
                        p: 2,
                        borderRadius: 2,
                        borderColor: 'grey.300',
                        '&:hover': { boxShadow: 2, borderColor: 'primary.main' }
                      }}
                    >
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <Box>
                          <Typography fontWeight="600">{item.name}</Typography>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                            Jenis: <b>{item.type?.code}</b> - {item.type?.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Berat: {item.weight} g | Harga: Rp {item.price.toLocaleString()}
                          </Typography>
                        </Box>
                        <Button
                          variant="outlined"
                          color="error"
                          size="small"
                          onClick={() => removeFromCart(item.id)}
                        >
                          Hapus
                        </Button>
                      </Box>
                    </Card>
                  ))}
                </Box>

                {/* Total Summary */}
                <Box sx={{ mt: 3, p: 3, bgcolor: 'grey.50', borderRadius: 2 }}>
                  <Typography variant="h6" fontWeight="bold" gutterBottom>
                    Ringkasan
                  </Typography>
                  <Box sx={{ display: 'grid', gap: 1 }}>
                    <Typography>🧾 Jumlah Barang: <b>{totalItems}</b> item</Typography>
                    <Typography>⚖️ Total Berat: <b>{totalWeight}</b> gram</Typography>
                    <Typography>💰 Total Harga Barang: <b>Rp {totalHargaBarang.toLocaleString()}</b></Typography>
                    <Typography>🎫 Total Potongan: <b>Rp {totalPotongan.toLocaleString()}</b></Typography>
                    <Divider sx={{ my: 1 }} />
                    <Typography variant="h6" fontWeight="bold" color="primary">
                      💵 Total Akhir: <b>Rp {totalAkhir.toLocaleString()}</b>
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          )}

          {/* SECTION 5: Tombol Aksi */}
          <Box sx={{ mt: 3, display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
            <Button
              variant="contained"
              color="primary"
              type="submit"
            >
              Simpan Pembelian
            </Button>
            <Button
              variant="outlined"
              color="error"
              onClick={() => {
                methods.reset()
                setCart([])
              }}
            >
              Batal
            </Button>
          </Box>

        </form>
      </FormProvider>  
    </Box>
  )
}

export default AddPurchaseDrawer
