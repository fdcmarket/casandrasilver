'use client'

import { useState, useEffect } from 'react'

import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import Box from '@mui/material/Box'
import MenuItem from '@mui/material/MenuItem'
import CircularProgress from '@mui/material/CircularProgress'
import { useForm, Controller } from 'react-hook-form'
import CustomTextField from '@core/components/mui/TextField'

type MasterCustomerItemType = {
  id: string
  code: string
  name: string
}

type Props = {
  open: boolean
  handleClose: () => void
  onSuccess?: () => void
  customerId: string | null        // ID pelanggan yang mau diedit
  initialData?: FormData           // data awal untuk prefill form
}

type FormData = {
  name: string
  email: string
  phone: string
  address: string
  typeId: string
  no_member: string
}

const EditCustomerDrawer = ({ open, handleClose, onSuccess, customerId, initialData }: Props) => {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [jenisOptions, setJenisOptions] = useState<MasterCustomerItemType[]>([])
  const [isLoading, setIsLoading] = useState(false)

  // todo initial data
  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm<FormData>({
    defaultValues: initialData || {
      email: '',
      name: '',
      phone: '',
      address: '',
      typeId: '',
      no_member: ''
    }
  })

  
  // fetch jenis options
  const fetchJenisOptions = async () => {
    try {
      const response = await fetch('/api/apps/casandra/master/jenis-customer')
      if (!response.ok) throw new Error('Failed to fetch item types')
      const data = await response.json()
      setJenisOptions(data)
    } catch (error) {
      console.error('Error fetching item types:', error)
      alert('Gagal memuat data jenis pelanggan')
    }
  }

  // prefill form ketika open + ada data
  useEffect(() => {
    if (open && initialData) {
      reset(initialData)
      setIsLoading(true)
      fetchJenisOptions().finally(() => setIsLoading(false))
    }
  }, [open, initialData, reset])

  const onSubmit = async (data: FormData) => {
    if (!customerId) return
    setIsSubmitting(true)
    try {
      const response = await fetch(`/api/apps/casandra/customer/${customerId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      })

      const result = await response.json()

      if (result.success) {
        alert('Data pelanggan berhasil diperbarui!')
        handleClose()
        onSuccess?.()
      } else {
        alert('Gagal memperbarui data: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error updating customer:', error)
      alert('Gagal memperbarui data')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReset = () => {
    handleClose()
    if (initialData) reset(initialData)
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
      {isLoading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px' }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <div className='flex items-center justify-between plb-5 pli-6'>
            <Typography variant='h5'>Edit Pelanggan</Typography>
            <IconButton size='small' onClick={handleReset} disabled={isSubmitting}>
              <i className='tabler-x text-2xl text-textPrimary' />
            </IconButton>
          </div>
          <Divider />

          <form onSubmit={handleSubmit(onSubmit)} className='flex flex-col gap-6 p-6'>
            <Controller
              name='name'
              control={control}
              rules={{ required: 'Nama pelanggan harus diisi' }}
              render={({ field }) => (
                <CustomTextField
                  {...field}
                  fullWidth
                  label='Nama Pelanggan'
                  error={!!errors.name}
                  helperText={errors.name?.message}
                  disabled={isSubmitting}
                />
              )}
            />

            <Controller
              name='email'
              control={control}
              rules={{ required: 'Email harus diisi' }}
              render={({ field }) => (
                <CustomTextField
                  {...field}
                  fullWidth
                  label='Email'
                  error={!!errors.email}
                  helperText={errors.email?.message}
                  disabled={isSubmitting}
                />
              )}
            />

            <Controller
              name='phone'
              control={control}
              rules={{ required: 'Telepon harus diisi' }}
              render={({ field }) => (
                <CustomTextField
                  {...field}
                  fullWidth
                  label='Telepon'
                  error={!!errors.phone}
                  helperText={errors.phone?.message}
                  disabled={isSubmitting}
                />
              )}
            />

            <Controller
              name='address'
              control={control}
              render={({ field }) => (
                <CustomTextField
                  {...field}
                  fullWidth
                  label='Alamat'
                  error={!!errors.address}
                  helperText={errors.address?.message}
                  disabled={isSubmitting}
                />
              )}
            />

            {/* Dropdown Jenis */}
            <Controller
              name='typeId'
              control={control}
              rules={{ required: 'Jenis Pelanggan harus dipilih' }}
              render={({ field }) => (
                <CustomTextField
                  select
                  fullWidth
                  label='Jenis Pelanggan'
                  {...field}
                  error={!!errors.typeId}
                  helperText={errors.typeId?.message}
                  disabled={isSubmitting}
                >
                  <MenuItem value=''>Pilih Jenis Pelanggan</MenuItem>
                  {jenisOptions.map(option => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.name}
                    </MenuItem>
                  ))}
                </CustomTextField>
              )}
            />

            <Controller
              name='no_member'
              control={control}
              render={({ field }) => (
                <CustomTextField
                  {...field}
                  fullWidth
                  label='No Member'
                  error={!!errors.no_member}
                  helperText={errors.no_member?.message}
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
                {isSubmitting ? 'Menyimpan...' : 'Perbarui'}
              </Button>
              <Button variant='tonal' color='error' onClick={handleReset} disabled={isSubmitting}>
                Batal
              </Button>
            </div>
          </form>
        </>
      )}
    </Drawer>
  )
}

export default EditCustomerDrawer
