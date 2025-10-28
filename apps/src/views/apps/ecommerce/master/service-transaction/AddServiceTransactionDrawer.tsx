'use client'

import { useEffect, useState } from 'react'
import Drawer from '@mui/material/Drawer'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import CircularProgress from '@mui/material/CircularProgress'
import MenuItem from '@mui/material/MenuItem'
import Autocomplete from '@mui/material/Autocomplete'
import TextField from '@mui/material/TextField'
import Grid from '@mui/material/Grid'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import Alert from '@mui/material/Alert'
import CustomTextField from '@core/components/mui/TextField'
import dayjs from 'dayjs'
import { useSession } from 'next-auth/react'

type Customer = {
  id: string
  name: string
  phone: string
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

type Props = {
  open: boolean
  onClose: () => void
  editData?: any | null
  onSaved: () => void
}

export default function AddServiceTransactionDrawer({ open, onClose, editData, onSaved }: Props) {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const isEdit = !!editData
  const [loading, setLoading] = useState(false)
  const [searchingCustomer, setSearchingCustomer] = useState(false)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([])
  const [banks, setBanks] = useState<Bank[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [selectedPaymentType, setSelectedPaymentType] = useState<PaymentType | null>(null)
  const [generatingCode, setGeneratingCode] = useState(false)

  const [form, setForm] = useState({
    date: dayjs().format('YYYY-MM-DD'),
    code: '',
    customer_name: '',
    customer_id: '',
    service_type: 'repair',
    item_name: '',
    amount: '',
    description: '',
    created_by_email: userEmail,
    // Tambahan field pembayaran
    paymentTypeId: '',
    bankId: '',
    paidAmount: '',
    paymentDate: dayjs().format('YYYY-MM-DD')
  })

  // Fetch payment types on component mount
  useEffect(() => {
    const fetchPaymentTypes = async () => {
      try {
        const res = await fetch('/api/apps/casandra/master/jenis-pembayaran') // ✅ PERBAIKAN: endpoint yang benar
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`)
        }
        const result = await res.json()
        
        if (result.success) {
          setPaymentTypes(result.data)
        } else {
          console.error('Failed to fetch payment types:', result.error)
        }
      } catch (error) {
        console.error('Error fetching payment types:', error)
        // Fallback data jika API error
        setPaymentTypes([
          { id: 'cash', code: 'CASH', name: 'Cash', isTransfer: false },
          { id: 'transfer', code: 'TRF', name: 'Transfer', isTransfer: true }
        ])
      }
    }
    
    if (open) {
      fetchPaymentTypes()
    }
  }, [open])

  // Effect untuk payment type change
  useEffect(() => {
    if (form.paymentTypeId) {
      const paymentType = paymentTypes.find(pt => pt.id === form.paymentTypeId)
      setSelectedPaymentType(paymentType || null)
      
      if (paymentType?.isTransfer) {
        fetchBanksByPaymentType(form.paymentTypeId)
      } else {
        setBanks([])
        setForm(prev => ({ ...prev, bankId: '' }))
      }
    } else {
      setSelectedPaymentType(null)
      setBanks([])
      setForm(prev => ({ ...prev, bankId: '' }))
    }
  }, [form.paymentTypeId, paymentTypes])

  const fetchBanksByPaymentType = async (paymentTypeId: string) => {
    try {
      const res = await fetch(`/api/apps/casandra/master/bank?paymentTypeId=${paymentTypeId}`) // ✅ PERBAIKAN: endpoint yang benar
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }
      const result = await res.json()
      
      if (result.success) {
        setBanks(result.data)
      } else {
        console.error('Failed to fetch banks:', result.error)
        setBanks([])
      }
    } catch (error) {
      console.error('Error fetching banks:', error)
      setBanks([])
    }
  }

  // Generate code automatically when drawer opens for new transaction
  useEffect(() => {
    if (open && !isEdit) {
      const generateCode = async () => {
        setGeneratingCode(true)
        try {
          const res = await fetch('/api/apps/casandra/service-transaction/generate-code')
          const json = await res.json()
          if (json.success) {
            setForm(prev => ({ ...prev, code: json.code }))
          } else {
            const fallbackCode = `SRV-${dayjs().format('YYYYMMDD')}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`
            setForm(prev => ({ ...prev, code: fallbackCode }))
          }
        } catch (err) {
          console.error('Gagal generate kode:', err)
          const fallbackCode = `SRV-${dayjs().format('YYYYMMDD')}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`
          setForm(prev => ({ ...prev, code: fallbackCode }))
        } finally {
          setGeneratingCode(false)
        }
      }
      generateCode()
    }
  }, [open, isEdit])

  useEffect(() => {
    if (open) {
      if (isEdit && editData) {
        setForm({
          date: dayjs(editData.date).format('YYYY-MM-DD'),
          code: editData.code || '',
          customer_name: editData.customer_name || '',
          customer_id: editData.customer_id || '',
          service_type: editData.service_type || 'repair',
          item_name: editData.item_name || '',
          amount: String(editData.amount || ''),
          description: editData.description || '',
          paymentTypeId: editData.paymentTypeId || '',
          bankId: editData.bankId || '',
          paidAmount: String(editData.paidAmount || ''),
          paymentDate: editData.paymentDate ? dayjs(editData.paymentDate).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD')
        })
        // Set selected customer for edit mode if available
        if (editData.customer_id) {
          setSelectedCustomer({
            id: editData.customer_id,
            name: editData.customer_name,
            phone: editData.customer_phone || '',
            no_member: editData.customer_no_member
          })
        }
        
        // Jika ada paymentTypeId, load banks jika diperlukan
        if (editData.paymentTypeId) {
          const paymentType = paymentTypes.find(pt => pt.id === editData.paymentTypeId)
          if (paymentType?.isTransfer && editData.bankId) {
            fetchBanksByPaymentType(editData.paymentTypeId)
          }
        }
      } else {
        setForm(prev => ({ 
          ...prev, 
          date: dayjs().format('YYYY-MM-DD'),
          customer_name: '', 
          customer_id: '',
          item_name: '', 
          amount: '', 
          description: '',
          paymentTypeId: '',
          bankId: '',
          paidAmount: '',
          paymentDate: dayjs().format('YYYY-MM-DD')
        }))
        setSelectedCustomer(null)
      }
    }
  }, [open, editData, paymentTypes])

  const searchCustomer = async (phone: string) => {
    if (phone.length < 3) {
      setCustomers([])
      return
    }
    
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

  const handleChange = (k: string, v: any) => setForm(prev => ({ ...prev, [k]: v }))

  // Hitung kembalian
  const calculateChange = () => {
    const amount = Number(form.amount) || 0
    const paidAmount = Number(form.paidAmount) || 0
    return Math.max(0, paidAmount - amount)
  }

  const handleSubmit = async () => {
    if (!form.customer_name || !form.service_type || !form.amount || !form.code) {
      alert('Lengkapi field yang wajib')
      return
    }

    // Validasi pembayaran jika ada paidAmount
    if (form.paidAmount && Number(form.paidAmount) > 0) {
      if (!form.paymentTypeId) {
        alert('Pilih jenis pembayaran terlebih dahulu')
        return
      }

      const paymentType = paymentTypes.find(pt => pt.id === form.paymentTypeId)
      if (paymentType?.isTransfer && !form.bankId) {
        alert('Bank harus dipilih untuk pembayaran transfer')
        return
      }
    }

    setLoading(true)
    try {
      const payload = {
        ...form,
        created_by_email: userEmail,
        amount: Number(form.amount),
        date: new Date(form.date).toISOString(),
        customer_id: selectedCustomer?.id || form.customer_id,
        customer_name: selectedCustomer?.name || form.customer_name,
        paidAmount: form.paidAmount ? Number(form.paidAmount) : 0,
        paymentDate: form.paidAmount ? new Date(form.paymentDate).toISOString() : null
      }

      const url = isEdit ? `/api/apps/casandra/service-transaction/${editData.id}` : '/api/apps/casandra/service-transaction'
      const method = isEdit ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }
      
      const json = await res.json()
      if (json.success) {
        alert(isEdit ? 'Transaksi berhasil diupdate' : 'Transaksi berhasil dibuat')
        onSaved()
        onClose()
      } else {
        alert(json.error || 'Gagal menyimpan')
      }
    } catch (err) {
      console.error(err)
      alert('Terjadi kesalahan saat menyimpan')
    } finally {
      setLoading(false)
    }
  }

  const changeAmount = calculateChange()

  return (
    <Drawer open={open} anchor="right" onClose={onClose} sx={{ '& .MuiDrawer-paper': { width: { xs: 320, sm: 500 } } }}>
      <Box p={3} display="flex" flexDirection="column" height="100%">
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
          <Typography variant="h6">{isEdit ? 'Edit Transaksi Servis' : 'Tambah Transaksi Servis'}</Typography>
          <Button onClick={onClose}><i className="tabler-x" /></Button>
        </Box>

        <Divider />

        <Box mt={2} display="flex" flexDirection="column" gap={3} sx={{ overflow: 'auto', flex: 1 }}>
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <CustomTextField 
                label="Tanggal" 
                type="date" 
                value={form.date} 
                onChange={e => handleChange('date', e.target.value)} 
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </Grid>

            <Grid item xs={12}>
              <CustomTextField 
                label="Kode Transaksi" 
                value={form.code} 
                onChange={e => handleChange('code', e.target.value)} 
                fullWidth
                disabled={!isEdit}
                helperText={generatingCode ? "Sedang generate kode..." : (isEdit ? "" : "")}
                InputProps={{
                  endAdornment: generatingCode ? <CircularProgress size={20} /> : null
                }}
              />
            </Grid>

            <Grid item xs={12}>
              <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                <Autocomplete
                  options={customers}
                  getOptionLabel={(option) => `${option.phone} - ${option.name}`}
                  loading={searchingCustomer}
                  onInputChange={(_, value) => searchCustomer(value)}
                  onChange={(_, value) => {
                    setSelectedCustomer(value)
                    setForm(prev => ({ 
                      ...prev, 
                      customer_id: value?.id || '',
                      customer_name: value?.name || '' 
                    }))
                  }}
                  value={selectedCustomer}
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
                  onClick={() => {
                    // TODO: Implement add customer modal
                    console.log('Tambah customer baru')
                  }}
                  sx={{ minWidth: 'auto', px: 3, height: '56px' }}
                  title="Tambah Customer Baru"
                >
                  <i className='tabler-plus' />
                </Button>
              </Box>
            </Grid>

            {!selectedCustomer && (
              <Grid item xs={12}>
                <CustomTextField 
                  label="Nama Pelanggan" 
                  value={form.customer_name} 
                  onChange={e => handleChange('customer_name', e.target.value)} 
                  fullWidth
                  helperText="Isi manual jika customer tidak ditemukan"
                />
              </Grid>
            )}

            <Grid item xs={12}>
              <CustomTextField 
                select 
                label="Jenis Servis" 
                value={form.service_type} 
                onChange={e => handleChange('service_type', e.target.value)}
                fullWidth
              >
                <MenuItem value="repair">Perbaikan</MenuItem>
                <MenuItem value="cleaning">Cuci</MenuItem>
                <MenuItem value="maintenance">Maintenance</MenuItem>
                <MenuItem value="other">Lainnya</MenuItem>
              </CustomTextField>
            </Grid>

            <Grid item xs={12}>
              <CustomTextField 
                label="Nama Barang" 
                value={form.item_name} 
                onChange={e => handleChange('item_name', e.target.value)} 
                fullWidth
              />
            </Grid>

            <Grid item xs={12}>
              <CustomTextField 
                label="Jumlah (Rp)" 
                type="number" 
                value={form.amount} 
                onChange={e => handleChange('amount', e.target.value)} 
                fullWidth
                required
                inputProps={{ min: 0 }}
              />
            </Grid>

            <Grid item xs={12}>
              <CustomTextField 
                label="Keterangan" 
                multiline 
                rows={3} 
                value={form.description} 
                onChange={e => handleChange('description', e.target.value)} 
                fullWidth
              />
            </Grid>

            <Grid item xs={12}>
              <Divider>Informasi Pembayaran</Divider>
            </Grid>

            <Grid item xs={12}>
              <FormControl fullWidth>
                <InputLabel>Jenis Pembayaran</InputLabel>
                <Select
                  value={form.paymentTypeId}
                  label="Jenis Pembayaran"
                  onChange={(e) => handleChange('paymentTypeId', e.target.value)}
                >
                  <MenuItem value="">Pilih Jenis Pembayaran</MenuItem>
                  {paymentTypes.map((type) => (
                    <MenuItem key={type.id} value={type.id}>
                      {type.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {selectedPaymentType?.isTransfer && (
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel>Bank</InputLabel>
                  <Select
                    value={form.bankId}
                    label="Bank"
                    onChange={(e) => handleChange('bankId', e.target.value)}
                  >
                    <MenuItem value="">Pilih Bank</MenuItem>
                    {banks.map((bank) => (
                      <MenuItem key={bank.id} value={bank.id}>
                        {bank.name} - {bank.accountNo} ({bank.accountName})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            )}

            <Grid item xs={12}>
              <CustomTextField 
                label="Jumlah Bayar (Rp)" 
                type="number" 
                value={form.paidAmount} 
                onChange={e => {
                  handleChange('paidAmount', e.target.value)
                  // Auto-set payment date when paid amount is entered
                  if (e.target.value && Number(e.target.value) > 0) {
                    handleChange('paymentDate', dayjs().format('YYYY-MM-DD'))
                  }
                }}
                fullWidth
                helperText="Opsional - isi jika sudah melakukan pembayaran"
                inputProps={{ min: 0 }}
              />
            </Grid>

            {form.paidAmount && Number(form.paidAmount) > 0 && (
              <Grid item xs={12}>
                <CustomTextField 
                  label="Tanggal Pembayaran" 
                  type="date" 
                  value={form.paymentDate} 
                  onChange={e => handleChange('paymentDate', e.target.value)} 
                  fullWidth
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
            )}

            {form.paidAmount && Number(form.paidAmount) > 0 && (
              <Grid item xs={12}>
                <Alert severity="info">
                  <Typography variant="body2">
                    <strong>Informasi Pembayaran:</strong><br />
                    Total: Rp {Number(form.amount || 0).toLocaleString('id-ID')}<br />
                    Jumlah Bayar: Rp {Number(form.paidAmount).toLocaleString('id-ID')}<br />
                    Kembalian: Rp {changeAmount.toLocaleString('id-ID')}
                  </Typography>
                </Alert>
              </Grid>
            )}
          </Grid>
        </Box>

        <Box mt="auto" display="flex" gap={2} justifyContent="flex-end" pt={3}>
          <Button variant="outlined" onClick={onClose}>Batal</Button>
          <Button variant="contained" onClick={handleSubmit} disabled={loading || generatingCode}>
            {loading ? <CircularProgress size={16} /> : (isEdit ? 'Simpan' : 'Tambah')}
          </Button>
        </Box>
      </Box>
    </Drawer>
  )
}
