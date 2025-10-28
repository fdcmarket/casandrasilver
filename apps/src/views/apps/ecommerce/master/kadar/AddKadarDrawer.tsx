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
  rate: number
  price: number
}

const AddKadarDrawer = ({ open, handleClose, onSuccess }: Props) => {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    control,
    handleSubmit,
    reset: resetForm,
    formState: { errors }
  } = useForm<FormData>()

  const resetFormData = () => {
    FormData = { code: '', rate: 0, price: 0 }
    resetForm({
      code: '',
      rate: 0,
      price: 0
    })
  }

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/apps/casandra/master/master-kadar', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })

      const result = await response.json()

      if (result.success) {
        alert('Data kadar berhasil ditambahkan!')
        resetFormData()
        handleClose()

        if (onSuccess) onSuccess()
      } else {
        alert('Gagal menambahkan data: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error adding kadar:', error)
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
        <Typography variant='h5'>Tambah Kadar Baru</Typography>
        <IconButton size='small' onClick={handleReset} disabled={isSubmitting}>
          <i className='tabler-x text-2xl text-textPrimary' />
        </IconButton>
      </div>
      <Divider />

      <div>
        <form onSubmit={handleSubmit(onSubmit)} className='flex flex-col gap-6 p-6'>
          <Controller
            name='code'
            control={control}
            rules={{ required: 'Kode harus diisi' }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='Kode Kadar'
                error={!!errors.code}
                helperText={errors.code?.message}
                disabled={isSubmitting}
                placeholder='Contoh: EMAS24, EMAS18'
              />
            )}
          />

          <Controller
            name='rate'
            control={control}
            rules={{
              required: 'Kadar harus diisi',
              min: { value: 0, message: 'Kadar minimal 0%' },
              max: { value: 9999, message: 'Kadar maksimal 9999%' }
            }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                type='number'
                label='Kadar (%)'
                error={!!errors.rate}
                helperText={errors.rate?.message}
                disabled={isSubmitting}
                onChange={e => field.onChange(parseInt(e.target.value) || 0)}
              />
            )}
          />

          <Controller
            name='price'
            control={control}
            rules={{
              required: 'Harga harus diisi',
              min: { value: 0, message: 'Harga harus positif' }
            }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                type='number'
                label='Harga per Gram (Rp)'
                error={!!errors.price}
                helperText={errors.price?.message}
                disabled={isSubmitting}
                onChange={e => field.onChange(parseFloat(e.target.value) || 0)}
                inputProps={{
                  step: '0.01',
                  min: '0'
                }}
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

export default AddKadarDrawer
