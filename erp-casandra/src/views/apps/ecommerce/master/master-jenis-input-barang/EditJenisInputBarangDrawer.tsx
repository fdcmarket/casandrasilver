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
  name: string
  description: string
  price: number
  fee: number
}

type Props = {
  open: boolean
  handleClose: () => void
  item: MasterKadar | null
  onSuccess?: () => void
}

type FormData = {
  code: string
  name: string
  description?: string
  fee?: number
  price?: number
}

const EditJenisInputBarangDrawer = ({ open, handleClose, item, onSuccess }: Props) => {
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
        name: item.name,
        description: item.description || '',
        fee: item.fee || 0,
        price: item.price || 0
      })
    }
  }, [item, reset])

  const onSubmit = async (data: FormData) => {
    if (!item) return

    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/apps/casandra/master/master-jenis-input-barang/${item.id}`, {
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
                label='Kode'
                error={!!errors.code}
                helperText={errors.code?.message}
                disabled={isSubmitting}
              />
            )}
          />

          <Controller
            name='name'
            control={control}
            rules={{ required: 'Name harus diisi' }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='Label'
                error={!!errors.name}
                helperText={errors.name?.message}
                disabled={isSubmitting}
              />
            )}
          />
           <Controller
            name='description'
            control={control}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='Keterangan'
                error={!!errors.name}
                helperText={errors.name?.message}
                disabled={isSubmitting}
              />
            )}
          />

          <Controller
            name='price'
            control={control}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                type='number'
                label='Harga'
                error={!!errors.price}
                helperText={errors.price?.message}
                disabled={isSubmitting}
              />
            )}
          />

          <Controller
            name='fee'
            control={control}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                type='number'
                label='Ongkos'
                error={!!errors.fee}
                helperText={errors.fee?.message}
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

export default EditJenisInputBarangDrawer
