'use client'

import { useState, useEffect } from 'react'
import {
  Drawer,
  Box,
  Typography,
  TextField,
  Button,
  Divider,
  CircularProgress
} from '@mui/material'
import dayjs from 'dayjs'
import { useSession } from 'next-auth/react'


type AddExpenseDrawerProps = {
  open: boolean
  onClose: () => void
  onSaved: () => void
  editData?: any | null
}

export default function AddExpenseDrawer({ open, onClose, onSaved, editData }: AddExpenseDrawerProps) {
    const { data: session } = useSession()
  const [loading, setLoading] = useState(false)
  const [code, setCode] = useState('')
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'))
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [image, setImage] = useState<File | null>(null)

  const fetchCode = async () => {
    try {
      const res = await fetch('/api/apps/casandra/finance/expenses/generate-code')
      const result = await res.json()
      if (result.success) setCode(result.code)
    } catch (err) {
      console.error('Gagal generate kode:', err)
    }
  }

  useEffect(() => {
    if (open) {
      if (editData) {
        setCode(editData.code)
        setDate(dayjs(editData.date).format('YYYY-MM-DD'))
        setAmount(editData.amount)
        setDescription(editData.description || '')
        setImage(null)
      } else {
        fetchCode()
        setDate(dayjs().format('YYYY-MM-DD'))
        setAmount('')
        setDescription('')
        setImage(null)
      }
    }
  }, [open, editData])

  const handleSubmit = async () => {
    if (!amount) {
      alert('Jumlah tidak boleh kosong')
      return
    }

    setLoading(true)

    try {
      let imageUrl = editData?.image_path_url || ''

      if (image) {
        // Upload image (placeholder)
        const formData = new FormData()
        formData.append('file', image)
        formData.append('created_by_id', session?.user?.id )
        const upload = await fetch('/api/upload', {
          method: 'POST',
          body: formData
        })
        const uploadRes = await upload.json()
        if (uploadRes.url) imageUrl = uploadRes.url
      }

      const payload = {
        code,
        date: new Date(date),
        amount: Number(amount),
        description,
        image_path_url: imageUrl,
        created_email: session?.user?.email
      }

      const method = editData ? 'PUT' : 'POST'
      const url = editData
        ? `/api/apps/casandra/finance/expenses/${editData.id}`
        : '/api/apps/casandra/finance/expenses'

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const result = await res.json()
      if (result.success) {
        onSaved()
        onClose()
      } else {
        alert('Gagal menyimpan data')
      }
    } catch (err) {
      console.error('Error saving expense:', err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <Box sx={{ width: 400, p: 3 }}>
        <Typography variant="h6" gutterBottom>
          {editData ? 'Edit Pengeluaran' : 'Tambah Pengeluaran'}
        </Typography>
        <Divider sx={{ mb: 3 }} />

        <TextField
          fullWidth
          label="Kode"
          value={code}
          margin="normal"
          InputProps={{ readOnly: true }}
        />
        <TextField
          fullWidth
          label="Tanggal"
          type="date"
          value={date}
          margin="normal"
          onChange={e => setDate(e.target.value)}
        />
        <TextField
          fullWidth
          label="Jumlah (Rp)"
          type="number"
          value={amount}
          margin="normal"
          onChange={e => setAmount(e.target.value)}
        />
        <TextField
          fullWidth
          label="Deskripsi"
          multiline
          rows={3}
          value={description}
          margin="normal"
          onChange={e => setDescription(e.target.value)}
        />

        <Box mt={2}>
          <Button variant="outlined" component="label" fullWidth>
            Upload Bukti
            <input
              type="file"
              hidden
              onChange={e => {
                const file = e.target.files?.[0]
                if (file) setImage(file)
              }}
            />
          </Button>
          {image && (
            <Typography variant="caption" color="text.secondary">
              {image.name}
            </Typography>
          )}
        </Box>

        <Box mt={4} display="flex" justifyContent="space-between">
          <Button variant="outlined" onClick={onClose}>
            Batal
          </Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={loading}
            startIcon={loading ? <CircularProgress size={18} /> : null}
          >
            {loading ? 'Menyimpan...' : 'Simpan'}
          </Button>
        </Box>
      </Box>
    </Drawer>
  )
}
