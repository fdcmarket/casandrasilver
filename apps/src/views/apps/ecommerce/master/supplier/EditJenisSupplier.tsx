'use client'

import { useState, useEffect } from 'react'

import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { useForm, Controller } from 'react-hook-form'

import CustomTextField from '@core/components/mui/TextField'

type MasterJenisBarang = {
  id: string
  email: string
  name: string
  phone: string
  address: string
}

type Props = {
  open: boolean
  handleClose: () => void
  item: MasterJenisBarang | null
  onSuccess?: () => void
}

type FormData = {
  email: string
  name: string,
  phone: string,
  address: string
}

const EditJenisBarangDrawer = ({ open, handleClose, item, onSuccess }: Props) => {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<FormData>()

  useEffect(() => {
    if (item) {
      reset({
        email: item.email,
        name: item.name,
        phone: item.phone,
        address: item.address
      })
    }
  }, [item, reset])

  const onSubmit = async (data: FormData) => {
    if (!item) return

    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/apps/casandra/master/supplier/${item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })

      const result = await response.json()

      if (result.success) {
        alert('Data supplier berhasil diperbarui!')
        handleClose()
        if (onSuccess) onSuccess()
      } else {
        alert('Gagal memperbarui data: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error updating supplier:', error)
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
        <Typography variant='h5'>Edit supplier</Typography>
        <IconButton size='small' onClick={handleReset} disabled={isSubmitting}>
          <i className='tabler-x text-2xl text-textPrimary' />
        </IconButton>
      </div>
      <Divider />

      <div>
        <form onSubmit={handleSubmit(onSubmit)} className='flex flex-col gap-6 p-6'>
          <Controller
            name='name'
            control={control}
            rules={{ required: 'nama harus diisi' }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='nama supplier'
                error={!!errors.name}
                helperText={errors.name?.message}
                disabled={isSubmitting}
              />
            )}
          />

          <Controller
            name='phone'
            control={control}
            rules={{ required: 'telpone harus diisi' }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='telpon supplier'
                error={!!errors.phone}
                helperText={errors.phone?.message}
                disabled={isSubmitting}
              />
            )}
          />

          <Controller
            name='address'
            control={control}
            rules={{ required: 'alamat harus diisi' }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='alamat supplier'
                error={!!errors.address}
                helperText={errors.address?.message}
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
    </Drawer>
  )
}

export default EditJenisBarangDrawer
