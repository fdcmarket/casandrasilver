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

type MasterKadar = {
  id: string
  code: string
  rate: number
  price: number
}

type Props = {
  open: boolean
  handleClose: () => void
  item: MasterKadar | null
  onSuccess?: () => void
}

type FormData = {
  code: string
  rate: number
  price: number
}

const EditKadarDrawer = ({ open, handleClose, item, onSuccess }: Props) => {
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
        code: item.code,
        rate: item.rate,
        price: item.price
      })
    }
  }, [item, reset])

  const onSubmit = async (data: FormData) => {
    if (!item) return

    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/apps/casandra/master/master-kadar/${item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })

      const result = await response.json()

      if (result.success) {
        alert('Data kadar berhasil diperbarui!')
        handleClose()
        if (onSuccess) onSuccess()
      } else {
        alert('Gagal memperbarui data: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error updating kadar:', error)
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
        <Typography variant='h5'>Edit Kadar</Typography>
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
              />
            )}
          />

          <Controller
            name='rate'
            control={control}
            rules={{
              required: 'Kadar harus diisi',
              min: { value: 0, message: 'Kadar minimal 0%' },
              max: { value: 100, message: 'Kadar maksimal 100%' }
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

export default EditKadarDrawer
