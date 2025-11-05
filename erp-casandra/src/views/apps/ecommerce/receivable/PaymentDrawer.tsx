'use client'

import { useState, useEffect } from 'react'
import Drawer from '@mui/material/Drawer'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import IconButton from '@mui/material/IconButton'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import FormControl from '@mui/material/FormControl'
import CustomTextField from '@core/components/mui/TextField'
import CircularProgress from '@mui/material/CircularProgress'
import Alert from '@mui/material/Alert'
import { useSession } from 'next-auth/react'

interface PaymentDrawerProps {
  open: boolean
  handleClose: () => void
  receivable: any
  onSuccess: () => void
}

const PaymentDrawer = ({ open, handleClose, receivable, onSuccess }: PaymentDrawerProps) => {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const { data: session } = useSession()
  const [formData, setFormData] = useState({
    amount_paid: '',
    payment_date: new Date().toISOString().split('T')[0],
    note: ''
  })

  useEffect(() => {
    if (receivable && open) {
      // Set maximum payment amount as remaining amount
      setFormData(prev => ({
        ...prev,
        amount_paid: receivable.remainingAmount.toString()
      }))
    }
  }, [receivable, open])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!receivable) return

    setIsSubmitting(true)

    try {
      // Get current user ID from session
   
      const created_by_id = session.user?.email

      if (!created_by_id) {
        alert('User tidak ditemukan. Silakan login ulang.')
        return
      }

      const response = await fetch('/api/apps/casandra/receivable/payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          receivable_id: receivable.id,
          amount_paid: formData.amount_paid,
          payment_date: formData.payment_date,
          note: formData.note,
          created_by_id
        })
      })

      const result = await response.json()

      if (result.success) {
        alert('Pembayaran berhasil dicatat!')
        onSuccess()
        handleClose()
        resetForm()
      } else {
        alert('Gagal mencatat pembayaran: ' + result.error)
      }
    } catch (error) {
      console.error('Error creating payment:', error)
      alert('Gagal mencatat pembayaran')
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setFormData({
      amount_paid: '',
      payment_date: new Date().toISOString().split('T')[0],
      note: ''
    })
  }

  const handleCloseDrawer = () => {
    handleClose()
    resetForm()
  }

  if (!receivable) return null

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
          <Typography variant='h5'>Input Pembayaran</Typography>
          <IconButton size='small' onClick={handleCloseDrawer}>
            <i className='tabler-x' />
          </IconButton>
        </Box>
        <Typography variant='body2'>Catat pembayaran piutang</Typography>
      </Box>
      <Divider />

      {/* Receivable Info */}
      <Box sx={{ p: 4, bgcolor: 'action.hover', borderRadius: 1, m: 4, mb: 0 }}>
        <Typography variant='subtitle2' gutterBottom>
          Informasi Piutang:
        </Typography>
        <Typography variant='body2'><strong>Kode:</strong> {receivable.code}</Typography>
        <Typography variant='body2'><strong>Customer:</strong> {receivable.customer?.name}</Typography>
        <Typography variant='body2'><strong>Total Piutang:</strong> {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(receivable.amount)}</Typography>
        <Typography variant='body2'><strong>Sudah Dibayar:</strong> {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(receivable.totalPaid)}</Typography>
        <Typography variant='body2' color="error.main">
          <strong>Sisa:</strong> {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(receivable.remainingAmount)}
        </Typography>
      </Box>

      <Box component="form" onSubmit={handleSubmit} sx={{ p: 4 }}>
        {receivable.remainingAmount > 0 && (
          <Alert severity="info" sx={{ mb: 4 }}>
            Maksimal pembayaran: {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(receivable.remainingAmount)}
          </Alert>
        )}

        <FormControl fullWidth sx={{ mb: 4 }}>
          <CustomTextField
            label="Jumlah Pembayaran"
            type="number"
            value={formData.amount_paid}
            onChange={e => {
              const value = parseFloat(e.target.value)
              if (value > receivable.remainingAmount) {
                alert('Jumlah pembayaran tidak boleh melebihi sisa piutang')
                setFormData({ ...formData, amount_paid: receivable.remainingAmount.toString() })
              } else {
                setFormData({ ...formData, amount_paid: e.target.value })
              }
            }}
            required
            placeholder="0"
            InputProps={{
              startAdornment: <Typography sx={{ mr: 1 }}>Rp</Typography>
            }}
          />
        </FormControl>

        <FormControl fullWidth sx={{ mb: 4 }}>
          <CustomTextField
            label="Tanggal Pembayaran"
            type="date"
            value={formData.payment_date}
            onChange={e => setFormData({ ...formData, payment_date: e.target.value })}
            required
            InputLabelProps={{
              shrink: true
            }}
          />
        </FormControl>

        <FormControl fullWidth sx={{ mb: 6 }}>
          <CustomTextField
            label="Keterangan Pembayaran"
            multiline
            rows={3}
            value={formData.note}
            onChange={e => setFormData({ ...formData, note: e.target.value })}
            placeholder="Tambahkan keterangan pembayaran..."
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
            disabled={isSubmitting || parseFloat(formData.amount_paid) <= 0}
            startIcon={isSubmitting ? <CircularProgress size={16} /> : null}
          >
            {isSubmitting ? 'Menyimpan...' : 'Simpan Pembayaran'}
          </Button>
        </Box>
      </Box>
    </Drawer>
  )
}

export default PaymentDrawer