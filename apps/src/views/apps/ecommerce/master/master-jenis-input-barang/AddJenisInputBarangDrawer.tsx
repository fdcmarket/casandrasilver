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
  fee: number
  price: number
}

const AddJenisInputBarangDrawer = ({ open, handleClose, onSuccess }: Props) => {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const {
    control,
    handleSubmit,
    reset: resetForm,
    formState: { errors }
  } = useForm<FormData>()

  const resetFormData = () => {
    FormData = { code: '', name: '' }
    resetForm({
      code: '',
      name: '',
      fee: 0,
      price: 0
    })
  }

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/apps/casandra/master/master-jenis-input-barang', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })

      const result = await response.json()

      if (result.success) {
        alert('Data input jenis pembelian barang berhasil ditambahkan!')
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
        <Typography variant='h5'>Tambah input jenis pembelian barang Baru</Typography>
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
          placeholder='Contoh: C01, C02'
              />
            )}
          />

          <Controller
            name='name'
            control={control}
            rules={{ required: 'Nama harus diisi' }}
            render={({ field }) => (
              <CustomTextField
          {...field}
          fullWidth
          label='Nama'
          error={!!errors.name}
          helperText={errors.name?.message}
          disabled={isSubmitting}
          placeholder='Contoh: cucian, patrian, beli'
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
          placeholder=''
              />
            )}
          />

          <Controller
            name='price'
            control={control}
            rules={{ required: 'Harga harus diisi' }}
            render={({ field }) => (
              <CustomTextField
          {...field}
          fullWidth
          label='Harga'
          error={!!errors.price}
          helperText={errors.price?.message}
          disabled={isSubmitting}
          placeholder='Contoh: 10000, 30000'
              />
            )}
          />
          <Controller
            name='fee'
            control={control}
            rules={{ required: 'Ongkos harus diisi' }}
            render={({ field }) => (
              <CustomTextField
          {...field}
          fullWidth
          label='Ongkos'
          error={!!errors.fee}
          helperText={errors.fee?.message}
          disabled={isSubmitting}
          placeholder='Contoh: 10000, 30000'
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

export default AddJenisInputBarangDrawer
