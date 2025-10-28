'use client'

import { useState } from 'react'

import Button from '@mui/material/Button'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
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
    resetForm({
      code: '',
      name: ''
    })
  }

  const onSubmit = async (data: FormData) => {
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/apps/casandra/master/jenis-barang', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      })

      const result = await response.json()

      if (result.success) {
        alert('Data jenis barang berhasil ditambahkan!')
        resetFormData()
        if (onSuccess) onSuccess(result.data)   // 👈 kirim data baru ke parent
      } else {
        alert('Gagal menambahkan data: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error adding jenis barang:', error)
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
        <Typography variant='h5'>Tambah jenis barang Baru</Typography>
        <IconButton size='small' onClick={handleReset} disabled={isSubmitting}>
          <i className='tabler-x text-2xl text-textPrimary' />
        </IconButton>
      </div>
      <Divider />

      <div>
        {/* form di sini tetap ada, tapi tombolnya bukan submit */}
        <form className='flex flex-col gap-6 p-6'>
          <Controller
            name='code'
            control={control}
            rules={{ required: 'Kode harus diisi' }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='Kode jenis barang'
                error={!!errors.code}
                helperText={errors.code?.message}
                disabled={isSubmitting}
                placeholder='Contoh: LN, EM'
              />
            )}
          />

          <Controller
            name='name'
            control={control}
            rules={{ required: 'Nama jenis barang harus diisi' }}
            render={({ field }) => (
              <CustomTextField
                {...field}
                fullWidth
                label='Nama jenis barang'
                error={!!errors.name}
                helperText={errors.name?.message}
                disabled={isSubmitting}
                placeholder='Contoh: liontin, kalung'
              />
            )}
          />

          <div className='flex items-center gap-4'>
            <Button
              variant='contained'
              type='button' // ✅ bukan submit
              disabled={isSubmitting}
              startIcon={isSubmitting ? <CircularProgress size={16} /> : null}
              onClick={handleSubmit(onSubmit)} // ✅ trigger manual
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan'}
            </Button>

            <Button
              variant='tonal'
              color='error'
              type='button' // tambahin biar aman
              onClick={handleReset}
              disabled={isSubmitting}
            >
              Batal
            </Button>
          </div>
        </form>
      </div>
    </Drawer>
  )
}

export default AddJenisBarangDrawer
