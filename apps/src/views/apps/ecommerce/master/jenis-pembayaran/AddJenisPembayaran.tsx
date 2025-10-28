'use client'

import { useState, useEffect } from 'react'

import Drawer from '@mui/material/Drawer'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import FormControlLabel from '@mui/material/FormControlLabel'
import Switch from '@mui/material/Switch'
import MenuItem from '@mui/material/MenuItem'

import CustomTextField from '@core/components/mui/TextField'

interface AddJenisPembayaranDrawerProps {
  open: boolean
  handleClose: () => void
  onSuccess: () => void
}

const AddJenisPembayaranDrawer = ({ open, handleClose, onSuccess }: AddJenisPembayaranDrawerProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    isTransfer: false
  })

  useEffect(() => {
    if (open) {
      // Generate auto code
      setFormData(prev => ({
        ...prev,
        code: `PAY${Date.now().toString().slice(-4)}`,
        name: '',
        isTransfer: false
      }))
    }
  }, [open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const response = await fetch('/api/apps/casandra/master/jenis-pembayaran', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      const result = await response.json()

      if (result.success) {
        alert('Jenis Pembayaran berhasil ditambahkan!')
        setFormData({
          code: '',
          name: '',
          isTransfer: false
        })
        onSuccess()
        handleClose()
      } else {
        alert('Gagal menambahkan jenis pembayaran: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error adding payment type:', error)
      alert('Gagal menambahkan jenis pembayaran')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleChange = (field: string) => (value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  return (
    <Drawer
      anchor='right'
      open={open}
      onClose={handleClose}
      PaperProps={{
        sx: { width: { xs: 300, sm: 400 } }
      }}
    >
      <Box className='flex items-center justify-between pli-6 plb-5'>
        <Typography variant='h5'>Tambah Jenis Pembayaran</Typography>
        <IconButton size='small' onClick={handleClose}>
          <i className='tabler-x' />
        </IconButton>
      </Box>
      <Box component='form' onSubmit={handleSubmit} className='p-6'>
        <CustomTextField
          fullWidth
          label='Kode Jenis Pembayaran'
          value={formData.code}
          onChange={e => handleChange('code')(e.target.value)}
          margin='normal'
          required
        />
        <CustomTextField
          fullWidth
          label='Nama Jenis Pembayaran'
          value={formData.name}
          onChange={e => handleChange('name')(e.target.value)}
          margin='normal'
          placeholder='Contoh: Tunai, Transfer, Kartu Kredit, dll.'
          required
        />
        <FormControlLabel
          control={
            <Switch
              checked={formData.isTransfer}
              onChange={e => handleChange('isTransfer')(e.target.checked)}
              color='primary'
            />
          }
          label={
            <Box>
              <Typography variant='body2'>Tipe Transfer</Typography>
              <Typography variant='caption' color='text.secondary'>
                Aktifkan jika jenis pembayaran ini memerlukan detail bank
              </Typography>
            </Box>
          }
          sx={{ mt: 2, mb: 2 }}
        />

        <Box className='flex items-center gap-4 mt-6'>
          <Button variant='tonal' color='secondary' onClick={handleClose} fullWidth>
            Batal
          </Button>
          <Button
            type='submit'
            variant='contained'
            fullWidth
            disabled={isSubmitting}
            startIcon={isSubmitting ? <CircularProgress size={16} /> : null}
          >
            {isSubmitting ? 'Menambah...' : 'Tambah'}
          </Button>
        </Box>
      </Box>
    </Drawer>
  )
}

export default AddJenisPembayaranDrawer
