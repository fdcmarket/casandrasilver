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
  Drawer,
  Divider,
  IconButton,
  Autocomplete,
  FormControl,
  InputLabel,
  Select,
  Alert
} from '@mui/material'

type Customer = {
  id: string
  name: string
  phone: string
  address?: string
  email?: string
  no_member?: string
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

type OrderForm = {
  code: string
  date: string
  customerId: string
  description: string
  dpAmount: number
  totalAmount: number
  status: string
  // Tambahan field pembayaran DP
  dpPaymentTypeId: string
  dpBankId: string
  dpPaidAmount: number
  paymentDate: string
}

const AddOrderDrawer = ({ open, onClose, onSuccess }: { 
  open: boolean
  onClose: () => void
  onSuccess: () => void
}) => {
  const { data: session } = useSession()
  const userEmail = session?.user?.email

  const [loading, setLoading] = useState(false)
  const [generatingCode, setGeneratingCode] = useState(false)
  const [searchingCustomer, setSearchingCustomer] = useState(false)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([])
  const [banks, setBanks] = useState<Bank[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [selectedPaymentType, setSelectedPaymentType] = useState<PaymentType | null>(null)

  const { control, handleSubmit, setValue, watch, reset } = useForm<OrderForm>({
    defaultValues: {
      code: '',
      date: new Date().toISOString().split('T')[0],
      customerId: '',
      description: '',
      dpAmount: 0,
      totalAmount: 0,
      status: 'antrian',
      dpPaymentTypeId: '',
      dpBankId: '',
      dpPaidAmount: 0,
      paymentDate: new Date().toISOString().split('T')[0]
    }
  })

  // Watch form values
  const watchDpAmount = watch('dpAmount')
  const watchTotalAmount = watch('totalAmount')
  const watchDpPaymentTypeId = watch('dpPaymentTypeId')
  const watchDpPaidAmount = watch('dpPaidAmount')

  // Reset form when drawer opens/closes
  useEffect(() => {
    if (open) {
      generateCode()
      fetchPaymentTypes()
      reset({
        code: '',
        date: new Date().toISOString().split('T')[0],
        customerId: '',
        description: '',
        dpAmount: 0,
        totalAmount: 0,
        status: 'antrian',
        dpPaymentTypeId: '',
        dpBankId: '',
        dpPaidAmount: 0,
        paymentDate: new Date().toISOString().split('T')[0]
      })
      setSelectedCustomer(null)
      setSelectedPaymentType(null)
      setCustomers([])
      setBanks([])
    }
  }, [open, reset])

  // Fetch payment types and banks when payment type changes
  useEffect(() => {
    if (watchDpPaymentTypeId) {
      const paymentType = paymentTypes.find(pt => pt.id === watchDpPaymentTypeId)
      setSelectedPaymentType(paymentType || null)
      
      if (paymentType?.isTransfer) {
        fetchBanksByPaymentType(watchDpPaymentTypeId)
      } else {
        setBanks([])
        setValue('dpBankId', '')
      }
    } else {
      setSelectedPaymentType(null)
      setBanks([])
      setValue('dpBankId', '')
    }
  }, [watchDpPaymentTypeId, paymentTypes])

  const generateCode = async () => {
    setGeneratingCode(true)
    try {
      const res = await fetch('/api/apps/casandra/order/generate-code')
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

  const fetchPaymentTypes = async () => {
    try {
      const res = await fetch('/api/apps/casandra/master/jenis-pembayaran')
      const result = await res.json()
      
      if (result.success) {
        setPaymentTypes(result.data)
      }
    } catch (error) {
      console.error('Error fetching payment types:', error)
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

  const searchCustomer = async (search: string) => {
    if (search.length < 3) return
    
    setSearchingCustomer(true)
    try {
      const res = await fetch(`/api/apps/casandra/customer/search?phone=${search}&limit=5`)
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
  

  const onSubmit = async (data: OrderForm) => {
    if (!selectedCustomer) {
      alert('Pilih customer terlebih dahulu')
      return
    }
  
    // Validasi DP tidak melebihi total
    if (data.dpAmount > data.totalAmount) {
      alert('Jumlah DP tidak boleh melebihi total harga')
      return
    }
  
    // Validasi pembayaran DP
    if (data.dpAmount > 0) {
      if (!data.dpPaymentTypeId) {
        alert('Pilih jenis pembayaran DP')
        return
      }
  
      const paymentType = paymentTypes.find(pt => pt.id === data.dpPaymentTypeId)
      if (paymentType?.isTransfer && !data.dpBankId) {
        alert('Bank harus dipilih untuk pembayaran DP transfer')
        return
      }
  
      if (!data.dpPaidAmount || data.dpPaidAmount <= 0) {
        alert('Masukkan jumlah pembayaran DP')
        return
      }
    }
  
    setLoading(true)
    try {
      const payload = {
        ...data,
        createdByEmail: userEmail,
        customerId: selectedCustomer.id,
        // Pastikan field yang dikirim sesuai dengan yang diharapkan API
        dpPaymentTypeId: data.dpPaymentTypeId || null,
        dpBankId: data.dpBankId || null,
        dpPaidAmount: data.dpPaidAmount || 0,
        paymentDate: data.paymentDate || null
      }
  
      const res = await fetch('/api/apps/casandra/order', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      })
  
      const result = await res.json()
  
      if (result.success) {
        alert('Pesanan berhasil dibuat')
        onSuccess()
        onClose()
      } else {
        alert('Gagal membuat pesanan: ' + result.error)
      }
    } catch (error) {
      console.error('Error creating order:', error)
      alert('Terjadi kesalahan saat menyimpan pesanan')
    } finally {
      setLoading(false)
    }
  }

  // Hitung sisa pembayaran
  const remainingAmount = Math.max(0, watchTotalAmount - watchDpAmount)

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{ '& .MuiDrawer-paper': { width: { xs: 300, sm: 400, md: 500 } } }}
    >
      <Box sx={{ p: 4, height: '100%', overflow: 'auto' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h6">Tambah Pesanan Baru</Typography>
          <IconButton onClick={onClose}>
            <i className='tabler-x' />
          </IconButton>
        </Box>

        <form onSubmit={handleSubmit(onSubmit)}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Controller
              name="code"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="No Pesanan"
                  fullWidth
                  disabled
                  InputProps={{
                    endAdornment: generatingCode && <CircularProgress size={20} />
                  }}
                />
              )}
            />

            <Controller
              name="date"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  type="date"
                  label="Tanggal"
                  InputLabelProps={{ shrink: true }}
                  fullWidth
                />
              )}
            />

            {/* Customer Search */}
            <Autocomplete
              options={customers}
              getOptionLabel={(option) => `${option.phone} - ${option.name}`}
              loading={searchingCustomer}
              onInputChange={(_, value) => searchCustomer(value)}
              onChange={(_, value) => {
                setSelectedCustomer(value)
                setValue('customerId', value?.id || '')
              }}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Cari Customer by No. Telepon"
                  placeholder="Masukkan nomor telepon..."
                  required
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

            <Controller
              name="description"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Keterangan Barang"
                  multiline
                  rows={3}
                  fullWidth
                  placeholder="Deskripsi barang pesanan..."
                />
              )}
            />

            <Controller
              name="totalAmount"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  type="number"
                  label="Total Harga (Rp)"
                  fullWidth
                  required
                  inputProps={{ min: 0 }}
                  onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                />
              )}
            />

            <Divider>Pembayaran DP (Optional)</Divider>

            <Controller
              name="dpAmount"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  type="number"
                  label="Jumlah DP (Rp)"
                  fullWidth
                  inputProps={{ 
                    min: 0,
                    max: watchTotalAmount
                  }}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value) || 0
                    field.onChange(value)
                    
                    // Auto-set paid amount sama dengan DP amount jika belum diisi
                    if (value > 0 && (!watchDpPaidAmount || watchDpPaidAmount === 0)) {
                      setValue('dpPaidAmount', value)
                    }
                  }}
                  helperText={`Maksimal: Rp ${watchTotalAmount.toLocaleString('id-ID')}`}
                />
              )}
            />

            {watchDpAmount > 0 && (
              <>
                <Controller
                  name="dpPaymentTypeId"
                  control={control}
                  render={({ field }) => (
                    <FormControl fullWidth>
                      <InputLabel>Jenis Pembayaran DP</InputLabel>
                      <Select
                        {...field}
                        label="Jenis Pembayaran DP"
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

                {selectedPaymentType?.isTransfer && (
                  <Controller
                    name="dpBankId"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel>Bank DP</InputLabel>
                        <Select
                          {...field}
                          label="Bank DP"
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
                )}

                <Controller
                  name="dpPaidAmount"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      type="number"
                      label="Jumlah Bayar DP (Rp)"
                      fullWidth
                      required={watchDpAmount > 0}
                      inputProps={{ min: 0 }}
                      onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                    />
                  )}
                />

                <Controller
                  name="paymentDate"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      type="date"
                      label="Tanggal Pembayaran DP"
                      InputLabelProps={{ shrink: true }}
                      fullWidth
                      required={watchDpAmount > 0}
                    />
                  )}
                />

                {/* Informasi Pembayaran */}
                <Alert severity="info" sx={{ mt: 2 }}>
                  <Typography variant="body2">
                    <strong>Informasi Pembayaran:</strong><br />
                    Total: Rp {watchTotalAmount.toLocaleString('id-ID')}<br />
                    DP: Rp {watchDpAmount.toLocaleString('id-ID')}<br />
                    Sisa: Rp {remainingAmount.toLocaleString('id-ID')}
                  </Typography>
                </Alert>
              </>
            )}

            <Controller
              name="status"
              control={control}
              render={({ field }) => (
                <TextField
                  {...field}
                  select
                  label="Status"
                  fullWidth
                >
                  <MenuItem value="antrian">Antrian</MenuItem>
                  <MenuItem value="lunas">Lunas</MenuItem>
                  <MenuItem value="batal">Batal</MenuItem>
                </TextField>
              )}
            />

            <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
              <Button
                type="submit"
                variant="contained"
                disabled={loading || !selectedCustomer}
                fullWidth
              >
                {loading ? <CircularProgress size={20} /> : 'Simpan Pesanan'}
              </Button>
              <Button
                type="button"
                variant="outlined"
                onClick={onClose}
                fullWidth
              >
                Batal
              </Button>
            </Box>
          </Box>
        </form>
      </Box>
    </Drawer>
  )
}

export default AddOrderDrawer
