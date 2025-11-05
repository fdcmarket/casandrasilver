'use client'

import { useState } from 'react'
import Drawer from '@mui/material/Drawer'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import FormControl from '@mui/material/FormControl'
import CustomTextField from '@core/components/mui/TextField'
import CircularProgress from '@mui/material/CircularProgress'
import { useSession } from 'next-auth/react'

interface AddReceivableDrawerProps {
  open: boolean
  handleClose: () => void
  onSuccess: () => void
}

const AddReceivableDrawer = ({ open, handleClose, onSuccess }: AddReceivableDrawerProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    amount: '',
    dueDate: new Date().toISOString().split('T')[0]
  })

  const { data: session } = useSession()
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      // Get current user ID from session (you might need to adjust this based on your auth setup)

      const created_by_id = session.user?.email

      if (!created_by_id) {
        alert('User tidak ditemukan. Silakan login ulang.')
        return
      }

      const response = await fetch('/api/apps/casandra/receivable', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          created_by_id
        })
      })

      const result = await response.json()

      if (result.success) {
        alert('Piutang berhasil ditambahkan!')
        onSuccess()
        handleClose()
        resetForm()
      } else {
        alert('Gagal menambahkan piutang: ' + result.error)
      }
    } catch (error) {
      console.error('Error creating receivable:', error)
      alert('Gagal menambahkan piutang')
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      amount: '',
      dueDate: new Date().toISOString().split('T')[0]
    })
  }

  const handleCloseDrawer = () => {
    handleClose()
    resetForm()
  }

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={handleCloseDrawer}
      PaperProps={{
        sx: { width: { xs: 300, sm: 400 } }
      }}
    >
      <Box className='header' sx={{ p: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant='h5'>Tambah Piutang</Typography>
          <IconButton size='small' onClick={handleCloseDrawer}>
            <i className='tabler-x' />
          </IconButton>
        </Box>
        <Typography variant='body2'>Tambahkan data piutang baru</Typography>
      </Box>
      <Divider />
      <Box component="form" onSubmit={handleSubmit} sx={{ p: 4 }}>
        <FormControl fullWidth sx={{ mb: 4 }}>
          <CustomTextField
            label="Nama"
            value={formData.name}
            onChange={e => setFormData({ ...formData, name: e.target.value })}
            required
            placeholder="Masukkan nama piutang"
          />
        </FormControl>

        <FormControl fullWidth sx={{ mb: 4 }}>
          <CustomTextField
            label="Nominal Piutang"
            type="number"
            value={formData.amount}
            onChange={e => setFormData({ ...formData, amount: e.target.value })}
            required
            placeholder="0"
            InputProps={{
              startAdornment: <Typography sx={{ mr: 1 }}>Rp</Typography>
            }}
          />
        </FormControl>

        <FormControl fullWidth sx={{ mb: 4 }}>
          <CustomTextField
            label="Tanggal Jatuh Tempo"
            type="date"
            value={formData.dueDate}
            onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
            required
            InputLabelProps={{
              shrink: true
            }}
          />
        </FormControl>

        <FormControl fullWidth sx={{ mb: 6 }}>
          <CustomTextField
            label="Keterangan"
            multiline
            rows={3}
            value={formData.description}
            onChange={e => setFormData({ ...formData, description: e.target.value })}
            placeholder="Tambahkan keterangan piutang..."
          />
        </FormControl>

        <Box sx={{ display: 'flex', gap: 3 }}>
          <Button
            fullWidth
            variant='tonal'
            color='secondary'
            onClick={handleCloseDrawer}
          >
            Batal
          </Button>
          <Button
            fullWidth
            type='submit'
            variant='contained'
            disabled={isSubmitting || !formData.name || !formData.amount}
            startIcon={isSubmitting ? <CircularProgress size={16} /> : null}
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </Box>
      </Box>
    </Drawer>
  )
}

export default AddReceivableDrawer