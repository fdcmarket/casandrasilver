'use client'

import { useState, useEffect } from 'react'

import Drawer from '@mui/material/Drawer'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import MenuItem from '@mui/material/MenuItem'

import CustomTextField from '@core/components/mui/TextField'

interface EditBankDrawerProps {
  open: boolean
  handleClose: () => void
  item: any
  onSuccess: () => void
}

type MasterJenisPembayaran = {
  id: string
  code: string
  name: string
  isTransfer: boolean
}

const EditBankDrawer = ({ open, handleClose, item, onSuccess }: EditBankDrawerProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [paymentTypes, setPaymentTypes] = useState<MasterJenisPembayaran[]>([])
  const [formData, setFormData] = useState({
    code: '',
    name: '',
    accountNo: '',
    accountName: '',
    paymentTypeId: ''
  })

  useEffect(() => {
    const fetchPaymentTypes = async () => {
      try {
        const res = await fetch('/api/apps/casandra/master/jenis-pembayaran')
        const json = await res.json()
        if (json.success) {
          setPaymentTypes(json.data)
        }
      } catch (error) {
        console.error('Error fetching payment types:', error)
      }
    }

    if (open) {
      fetchPaymentTypes()
      if (item) {
        setFormData({
          code: item.code || '',
          name: item.name || '',
          accountNo: item.accountNo || '',
          accountName: item.accountName || '',
          paymentTypeId: item.paymentType?.id || ''
        })
      }
    }
  }, [open, item])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!item) return

    setIsSubmitting(true)

    try {
      const response = await fetch(`/api/apps/casandra/master/bank/${item.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      })

      const result = await response.json()

      if (result.success) {
        alert('Bank berhasil diupdate!')
        onSuccess()
        handleClose()
      } else {
        alert('Gagal mengupdate bank: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error updating bank:', error)
      alert('Gagal mengupdate bank')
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
        <Typography variant='h5'>Edit Bank</Typography>
        <IconButton size='small' onClick={handleClose}>
          <i className='tabler-x' />
        </IconButton>
      </Box>
      <Box component='form' onSubmit={handleSubmit} className='p-6'>
        <CustomTextField
          fullWidth
          label='Kode Bank'
          value={formData.code}
          onChange={e => handleChange('code')(e.target.value)}
          margin='normal'
          required
        />
        <CustomTextField
          fullWidth
          label='Nama Bank'
          value={formData.name}
          onChange={e => handleChange('name')(e.target.value)}
          margin='normal'
          required
        />
        <CustomTextField
          fullWidth
          label='Nomor Rekening'
          value={formData.accountNo}
          onChange={e => handleChange('accountNo')(e.target.value)}
          margin='normal'
          required
        />
        <CustomTextField
          fullWidth
          label='Nama Pemilik Rekening'
          value={formData.accountName}
          onChange={e => handleChange('accountName')(e.target.value)}
          margin='normal'
          required
        />
        <CustomTextField
          select
          fullWidth
          label='Jenis Pembayaran'
          value={formData.paymentTypeId}
          onChange={e => handleChange('paymentTypeId')(e.target.value)}
          margin='normal'
          required
        >
          <MenuItem value=''>Pilih Jenis Pembayaran</MenuItem>
          {paymentTypes.map(type => (
            <MenuItem key={type.id} value={type.id}>
              {type.name} {type.isTransfer ? '(Transfer)' : ''}
            </MenuItem>
          ))}
        </CustomTextField>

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
            {isSubmitting ? 'Mengupdate...' : 'Update'}
          </Button>
        </Box>
      </Box>
    </Drawer>
  )
}

export default EditBankDrawer
