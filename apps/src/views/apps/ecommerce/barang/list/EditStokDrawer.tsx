'use client'

import { useState, useEffect } from 'react'
import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { useForm, Controller } from 'react-hook-form'
import CustomTextField from '@core/components/mui/TextField'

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

type StockItemResponse = {
  id: string
  code: string
  berat: number
  image_path_url: string | null
  item_type: { id: string; code: string; name: string }
  kadar: { id: string; code: string; price: number }
  created_by: { id: string; name: string; email: string }
}

type Props = {
  open: boolean
  handleClose: () => void
  item: StockItemResponse | null
  onSuccess?: () => void
}

type FormData = {
  kode_jenis: string
  kode_kadar: string
  berat: number
}

const EditStockDrawer = ({ open, handleClose, item, onSuccess }: Props) => {
  const [jenisOptions, setJenisOptions] = useState<MasterItemType[]>([])
  const [kadarOptions, setKadarOptions] = useState<MasterKadar[]>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [generatedCode, setGeneratedCode] = useState<string>('')

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm<FormData>()

  const watchJenis = watch('kode_jenis')
  const watchKadar = watch('kode_kadar')
  const watchBerat = watch('berat')

  // Reset form ketika item berubah
  useEffect(() => {
    if (item) {
      reset({
        kode_jenis: item.item_type.id,
        kode_kadar: item.kadar.id,
        berat: item.berat
      })
      setGeneratedCode(item.code) // default dari item existing
    }
  }, [item, reset])

  // Load options
  useEffect(() => {
    if (open) {
      setIsLoading(true)
      Promise.all([fetchJenisOptions(), fetchKadarOptions()]).finally(() => setIsLoading(false))
    }
  }, [open])

  // Generate kode otomatis
  useEffect(() => {
    const generateCode = async () => {
      if (watchJenis && watchKadar) {
        try {
          const res = await fetch('/api/apps/casandra/stock/generate-code', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              kodeJenisId: watchJenis,
              kodeKadarId: watchKadar,
              berat: watchBerat
            })
          })
          if (res.ok) {
            const data = await res.json()
            if (data.success) setGeneratedCode(data.code)
          }
        } catch (err) {
          console.error('Failed to generate code:', err)
        }
      }
    }
    generateCode()
  }, [watchJenis, watchKadar, watchBerat])

  const fetchJenisOptions = async () => {
    try {
      const response = await fetch('/api/apps/casandra/master/item-types')
      if (response.ok) {
        const data = await response.json()
        setJenisOptions(data)
      }
    } catch (error) {
      console.error('Error fetching item types:', error)
    }
  }

  const fetchKadarOptions = async () => {
    try {
      const response = await fetch('/api/apps/casandra/master/kadar')
      if (response.ok) {
        const data = await response.json()
        setKadarOptions(data)
      }
    } catch (error) {
      console.error('Error fetching kadar data:', error)
    }
  }

  const onSubmit = async (data: FormData) => {
    if (!item) return

    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/apps/casandra/stock/${item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          kode_jenis_id: data.kode_jenis,
          kode_kadar_id: data.kode_kadar,
          berat: data.berat,
          code: generatedCode
        })
      })

      const result = await response.json()

      if (result.success) {
        alert('Data berhasil diperbarui!')
        handleClose()
        if (onSuccess) onSuccess()
      } else {
        alert('Gagal memperbarui data: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error updating item:', error)
      alert('Gagal memperbarui data')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReset = () => {
    handleClose()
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
        <Typography variant='h5'>Edit Stok</Typography>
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
            {/* Kode (auto-generated, read-only) */}
            <CustomTextField
              fullWidth
              label='Kode'
              value={generatedCode}
              InputProps={{ readOnly: true }}
              variant='outlined'
            />

            {/* Kode Jenis Dropdown */}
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

            {/* Berat */}
            <Controller
              name='berat'
              control={control}
              rules={{
                required: 'Berat harus diisi.',
                min: { value: 0.01, message: 'Berat harus lebih dari 0.' }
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
                {isSubmitting ? 'Menyimpan...' : 'Simpan Perubahan'}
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

export default EditStockDrawer
