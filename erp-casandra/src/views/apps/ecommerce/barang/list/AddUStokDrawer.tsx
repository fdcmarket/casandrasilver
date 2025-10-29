// React Imports
import { useState, useRef, useEffect } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { useSession } from 'next-auth/react'

// Third-party Imports
import { useForm, Controller } from 'react-hook-form'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

// Database Types
type MasterKadar = {
  id: string
  code: string
  rate: number
  price: number
}

type MasterItemType = {
  id: string
  code: string
  name: string
}

type Props = {
  open: boolean
  handleClose: () => void
  onSuccess?: () => void // Callback untuk refresh data setelah sukses
}

type FormValidateType = {
  kode_jenis: string
  kode_kadar: string
  berat: number
}

// Vars
const initialData = {
  gambar: null
}

const AddStockDrawer = (props: Props) => {
  // Props
  const { open, handleClose, onSuccess } = props

  // States
  const [jenisOptions, setJenisOptions] = useState<MasterItemType[]>([])
  const [kadarOptions, setKadarOptions] = useState<MasterKadar[]>([])
  const [selectedJenis, setSelectedJenis] = useState<MasterItemType | null>(null)
  const [selectedKadar, setSelectedKadar] = useState<MasterKadar | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [generatedCode, setGeneratedCode] = useState<string>('')

  // Refs
  const { data: session, status } = useSession()
  const userEmail = session?.user?.email

  // Hooks
  const {
    control,
    reset: resetForm,
    handleSubmit,
    formState: { errors },
    watch,
    setValue
  } = useForm<FormValidateType>({
    defaultValues: {
      kode_jenis: '',
      kode_kadar: '',
      berat: 0
    }
  })

  // Watch for changes in dropdown selections
  const watchKodeJenis = watch('kode_jenis')
  const watchKodeKadar = watch('kode_kadar')
  const watchBerat = watch('berat')
  // Generate kode setelah pilih jenis & kadar
useEffect(() => {
  const generateCode = async () => {
    if (watchKodeJenis && watchKodeKadar) {
      try {
        const res = await fetch('/api/apps/casandra/stock/generate-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            kodeJenisId: watchKodeJenis,
            kodeKadarId: watchKodeKadar,
            berat: watchBerat
           })
        })

        if (!res.ok) throw new Error('Failed to generate code')

        const data = await res.json()
        setGeneratedCode(data.code || '')
      } catch (error) {
        console.error(error)
        setGeneratedCode('')
      }
    } else {
      setGeneratedCode('')
    }
  }

  generateCode()
}, [watchKodeJenis, watchKodeKadar, watchBerat])

  // Fetch data from API
  const fetchJenisOptions = async () => {
    try {
      const response = await fetch('/api/apps/casandra/master/item-types')

      if (!response.ok) {
        throw new Error('Failed to fetch item types')
      }

      const data = await response.json()

      setJenisOptions(data)
    } catch (error) {
      console.error('Error fetching item types:', error)
      alert('Gagal memuat data jenis barang')
    }
  }

  const fetchKadarOptions = async () => {
    try {
      const response = await fetch('/api/apps/casandra/master/kadar')

      if (!response.ok) {
        throw new Error('Failed to fetch kadar data')
      }

      const data = await response.json()

      setKadarOptions(data)
    } catch (error) {
      console.error('Error fetching kadar data:', error)
      alert('Gagal memuat data kadar')
    }
  }

  // Load options when component mounts or opens
  useEffect(() => {
    if (open) {
      setIsLoading(true)
      Promise.all([fetchJenisOptions(), fetchKadarOptions()]).finally(() => setIsLoading(false))
    }
  }, [open])

  // Update selected jenis when dropdown changes
  useEffect(() => {
    if (watchKodeJenis) {
      const found = jenisOptions.find(option => option.id === watchKodeJenis)

      setSelectedJenis(found || null)
    } else {
      setSelectedJenis(null)
    }
  }, [watchKodeJenis, jenisOptions])

  // Update selected kadar when dropdown changes
  useEffect(() => {
    if (watchKodeKadar) {
      const found = kadarOptions.find(option => option.id === watchKodeKadar)

      setSelectedKadar(found || null)
    } else {
      setSelectedKadar(null)
    }
  }, [watchKodeKadar, kadarOptions])

  const onSubmit = async (data: FormValidateType) => {
    if (!userEmail) {
      alert('User email tidak ditemukan. Silakan login ulang.')

      return
    }

    if (!data.kode_jenis || !data.kode_kadar || data.berat <= 0) {
      alert('Harap isi semua field yang diperlukan')

      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch('/api/apps/casandra/stock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_email: userEmail,
          kode_jenis_id: data.kode_jenis,
          kode_kadar_id: data.kode_kadar,
          berat: data.berat,
          code: generatedCode
        })
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))

        throw new Error(errorData.message || 'Failed to create stock item')
      }

      const result = await response.json()

      console.log('Stock item created:', result)

      alert('Data berhasil disimpan!')

      // Reset form dan tutup drawer
      resetFormData()
      //handleClose()

      // Panggil callback untuk refresh data
      if (onSuccess) {
        onSuccess()
      }
    } catch (error: any) {
      console.error('Error submitting data:', error)
      alert(`Gagal menyimpan data: ${error.message || 'Silakan coba lagi.'}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetFormData = () => {
    setSelectedJenis(null)
    setSelectedKadar(null)
    resetForm({
      kode_jenis: '',
      kode_kadar: '',
      berat: 0
    })
  }

  const handleReset = () => {
    handleClose()

    // Delay reset sedikit agar animasi close smooth
    setTimeout(() => {
      resetFormData()
    }, 300)
  }

  // Tampilkan loading jika session masih loading
  if (status === 'loading') {
    return (
      <Drawer open={open} anchor='right' variant='temporary' onClose={handleReset}>
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
          <CircularProgress />
        </Box>
      </Drawer>
    )
  }

  // Jika tidak authenticated, tampilkan pesan
  if (status === 'unauthenticated') {
    return (
      <Drawer open={open} anchor='right' variant='temporary' onClose={handleReset}>
        <Box sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant='h6' color='error'>
            Anda harus login untuk menambah stok
          </Typography>
        </Box>
      </Drawer>
    )
  }

  return (
    <Drawer
      open={open}
      anchor='right'
      variant='temporary'
      onClose={handleReset}
      ModalProps={{ keepMounted: true }}
      sx={{ '& .MuiDrawer-paper': { width: { xs: 300, sm: 400 } } }}
    >
      <div className='flex items-center justify-between plb-5 pli-6'>
        <Typography variant='h5'>Tambah Stok Baru</Typography>
        <IconButton size='small' onClick={handleReset} disabled={isSubmitting}>
          <i className='tabler-x text-2xl text-textPrimary' />
        </IconButton>
      </div>
      <Divider />

      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
          <CircularProgress />
        </Box>
      ) : (
        <div>
          <form onSubmit={handleSubmit(onSubmit)} className='flex flex-col gap-6 p-6'>
            {/* Kode Jenis Dropdown */}
            <CustomTextField
              fullWidth
              label='Kode Stok'
              value={generatedCode || ''}
              InputProps={{ readOnly: true }}
              variant='outlined'
              disabled
            />
            <Controller
              name='kode_jenis'
              control={control}
              rules={{ required: 'Kode jenis harus dipilih' }}
              render={({ field }) => (
                <CustomTextField
                  select
                  fullWidth
                  label='Kode Jenis'
                  {...field}
                  error={!!errors.kode_jenis}
                  helperText={errors.kode_jenis?.message}
                  disabled={isSubmitting}
                >
                  <MenuItem value=''>Pilih Kode Jenis</MenuItem>
                  {jenisOptions.map(option => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.code} - {option.name}
                    </MenuItem>
                  ))}
                </CustomTextField>
              )}
            />

            {/* Nama Jenis (Auto-filled, Read-only) */}
            <CustomTextField
              fullWidth
              label='Nama Jenis'
              value={selectedJenis?.name || ''}
              InputProps={{ readOnly: true }}
              variant='outlined'
              disabled={isSubmitting}
            />

            {/* Kode Kadar Dropdown */}
            <Controller
              name='kode_kadar'
              control={control}
              rules={{ required: 'Kode kadar harus dipilih' }}
              render={({ field }) => (
                <CustomTextField
                  select
                  fullWidth
                  label='Kode Kadar'
                  {...field}
                  error={!!errors.kode_kadar}
                  helperText={errors.kode_kadar?.message}
                  disabled={isSubmitting}
                >
                  <MenuItem value=''>Pilih Kode Kadar</MenuItem>
                  {kadarOptions.map(option => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.code} - {option.rate}%
                    </MenuItem>
                  ))}
                </CustomTextField>
              )}
            />

            {/* Kadar (Auto-filled, Read-only) */}
            <CustomTextField
              fullWidth
              label='Kadar'
              value={selectedKadar ? `${selectedKadar.rate}%` : ''}
              InputProps={{ readOnly: true }}
              variant='outlined'
              disabled={isSubmitting}
            />

            {/* Harga (Auto-filled, Read-only) */}
            <CustomTextField
              fullWidth
              label='Harga per Gram'
              value={selectedKadar ? `Rp ${selectedKadar.price.toLocaleString('id-ID')}` : ''}
              InputProps={{ readOnly: true }}
              variant='outlined'
              disabled={isSubmitting}
            />

            {/* Berat */}
            <Controller
              name='berat'
              control={control}
              rules={{
                required: 'Berat harus diisi.',
                min: { value: 0.01, message: 'Berat harus lebih dari 0.' },
                validate: value => !isNaN(value) || 'Berat harus berupa angka.'
              }}
              render={({ field }) => (
                <CustomTextField
                  {...field}
                  fullWidth
                  type='number'
                  inputProps={{
                    step: '0.01',
                    min: '0.01'
                  }}
                  label='Berat (gram)'
                  placeholder='0.00'
                  onChange={e => field.onChange(parseFloat(e.target.value))}
                  error={!!errors.berat}
                  helperText={errors.berat?.message}
                  disabled={isSubmitting}
                />
              )}
            />

            <div className='flex items-center gap-4'>
              <Button
                variant='contained'
                type='submit'
                disabled={isSubmitting}
                startIcon={isSubmitting ? <CircularProgress size={16} /> : null}
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan'}
              </Button>
              <Button variant='tonal' color='error' onClick={handleReset} disabled={isSubmitting}>
                Batal
              </Button>
            </div>
          </form>
        </div>
      )}
    </Drawer>
  )
}

export default AddStockDrawer
