'use client'

import { useState } from 'react'

import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { useForm, Controller } from 'react-hook-form'

import CustomTextField from '@core/components/mui/TextField'

type Props = {
  open: boolean
  handleClose: () => void
  onSuccess?: () => void
}

type FormData = {
  code: string
  name: string
}

const AddJenisBarangDrawer = ({ open, handleClose, onSuccess }: Props) => {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    control,
    handleSubmit,
    reset: resetForm,
    formState: { errors }
  } = useForm<FormData>()

  const resetFormData = () => {
    FormData = { address: '', name:'', email:'', phone:'' }
    resetForm({
      email: '',
      name:'',
      phone: '',
      address: ''
    })
  }

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/apps/casandra/master/supplier', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })

      const result = await response.json()

      if (result.success) {
        alert('Data supplier berhasil ditambahkan!')
        resetFormData()
        handleClose()

        if (onSuccess) onSuccess()
      } else {
        alert('Gagal menambahkan data: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error adding supplier:', error)
      alert('Gagal menambahkan data')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleReset = () => {
    handleClose()
    resetFormData()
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
        <Typography variant='h5'>Tambah supplier Baru</Typography>
        <IconButton size='small' onClick={handleReset} disabled={isSubmitting}>
          <i className='tabler-x text-2xl text-textPrimary' />
        </IconButton>
      </div>
      <Divider />

      <div>
        <form onSubmit={handleSubmit(onSubmit)} className='flex flex-col gap-6 p-6'>
          <Controller
            name='email'
            control={control}
            rules={{ required: 'email' }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='Email'
                error={!!errors.code}
                helperText={errors.email?.message}
                disabled={isSubmitting}
                placeholder=''
              />
            )}
          />

        <Controller
            name='name'
            control={control}
            rules={{ required: 'nama supplier harus diisi' }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='nama supplier'
                error={!!errors.name}
                helperText={errors.name?.message}
                disabled={isSubmitting}
                placeholder=''
              />
            )}
          />

        <Controller
            name='phone'
            control={control}
            rules={{ required: 'Telpone supplier harus diisi' }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='Phone'
                error={!!errors.phone}
                helperText={errors.phone?.message}
                disabled={isSubmitting}
                placeholder=''
              />
            )}
          />

          <Controller
            name='address'
            control={control}
            rules={{ required: 'Alamat supplier harus diisi' }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='Alamat'
                error={!!errors.address}
                helperText={errors.address?.message}
                disabled={isSubmitting}
                placeholder=''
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
    </Drawer>
  )
}

export default AddJenisBarangDrawer
