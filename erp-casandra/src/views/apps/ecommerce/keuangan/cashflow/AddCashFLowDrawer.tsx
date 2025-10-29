'use client'

import { useEffect, useState } from 'react'
import Drawer from '@mui/material/Drawer'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import CircularProgress from '@mui/material/CircularProgress'
import MenuItem from '@mui/material/MenuItem'
import CustomTextField from '@core/components/mui/TextField'
import dayjs from 'dayjs'

type Props = {
  open: boolean
  onClose: () => void
  editData?: any | null // jika ada -> mode edit
  onSaved: () => void   // callback setelah simpan
}

const AddCashFlowDrawer = ({ open, onClose, editData, onSaved }: Props) => {
  const isEditMode = !!editData
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    date: dayjs().format('YYYY-MM-DD'),
    code: '',
    type: 'income',
    amount: '',
    description: ''
  })

  useEffect(() => {
    if (isEditMode && editData) {
      setForm({
        date: dayjs(editData.date).format('YYYY-MM-DD'),
        code: editData.code || '',
        type: editData.type || 'income',
        amount: String(editData.amount || ''),
        description: editData.description || ''
      })
    } else {
      // Reset form saat tambah baru
      setForm({
        date: dayjs().format('YYYY-MM-DD'),
        code: '',
        type: 'income',
        amount: '',
        description: ''
      })
    }
  }, [editData, open])

  const handleChange = (field: string, value: string) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmit = async () => {
    if (!form.amount || isNaN(Number(form.amount))) {
      alert('Jumlah harus berupa angka')
      return
    }

    setLoading(true)
    try {
      const res = await fetch(
        isEditMode
          ? `/api/apps/casandra/cash-flow/${editData.id}`
          : '/api/apps/casandra/cash-flow',
        {
          method: isEditMode ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...form,
            amount: Number(form.amount)
          })
        }
      )

      const result = await res.json()
      if (result.success) {
        onSaved()
        onClose()
      } else {
        alert(result.error || 'Gagal menyimpan data')
      }
    } catch (error) {
      console.error('Error saving cash flow:', error)
      alert('Terjadi kesalahan saat menyimpan data')
    } finally {
      setLoading(false)
    }
  }

  const handleGenerateCode = async () => {
    try {
      const res = await fetch('/api/apps/casandra/cash-flow/generate-code')
      const json = await res.json()
      if (json.success) {
        setForm(prev => ({ ...prev, code: json.code }))
      }
    } catch (err) {
      alert('Gagal generate kode')
    }
  }

  return (
    <Drawer
      open={open}
      anchor='right'
      onClose={onClose}
      sx={{ '& .MuiDrawer-paper': { width: { xs: 320, sm: 400 } } }}
    >
      <Box className='flex items-center justify-between p-6'>
        <Typography variant='h6'>
          {isEditMode ? 'Edit Cash Flow' : 'Tambah Cash Flow'}
        </Typography>
        <Button onClick={onClose}>
          <i className='tabler-x text-xl' />
        </Button>
      </Box>

      <Divider />

      <Box className='p-6 flex flex-col gap-4'>
        <CustomTextField
          fullWidth
          label='Tanggal'
          type='date'
          value={form.date}
          onChange={e => handleChange('date', e.target.value)}
        />

        <Box className='flex items-center gap-2'>
          <CustomTextField
            fullWidth
            label='Kode'
            value={form.code}
            onChange={e => handleChange('code', e.target.value)}
          />
          {!isEditMode && (
            <Button variant='outlined' onClick={handleGenerateCode}>
              Generate
            </Button>
          )}
        </Box>

        <CustomTextField
          select
          fullWidth
          label='Tipe'
          value={form.type}
          onChange={e => handleChange('type', e.target.value)}
        >
          <MenuItem value='income'>Pemasukan</MenuItem>
          <MenuItem value='expense'>Pengeluaran</MenuItem>
        </CustomTextField>

        <CustomTextField
          fullWidth
          label='Jumlah (Rp)'
          type='number'
          value={form.amount}
          onChange={e => handleChange('amount', e.target.value)}
        />

        <CustomTextField
          fullWidth
          label='Deskripsi'
          multiline
          rows={3}
          value={form.description}
          onChange={e => handleChange('description', e.target.value)}
        />
      </Box>

      <Divider />

      <Box className='flex justify-end gap-3 p-6'>
        <Button variant='tonal' color='secondary' onClick={onClose}>
          Batal
        </Button>
        <Button
          variant='contained'
          onClick={handleSubmit}
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} /> : undefined}
        >
          {isEditMode ? 'Simpan Perubahan' : 'Simpan'}
        </Button>
      </Box>
    </Drawer>
  )
}

export default AddCashFlowDrawer
