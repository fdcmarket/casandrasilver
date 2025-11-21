'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useForm, Controller } from 'react-hook-form'
import { useRouter } from 'next/navigation'
import {
  Box, Card, CardContent, Grid, TextField, Typography, Button, CircularProgress
} from '@mui/material'

type FormT = { code: string; date: string; description: string }

export default function AddStockOpnameForm() {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const router = useRouter()
  const [generating, setGenerating] = useState(false)
  const [loading, setLoading] = useState(false)

  const { control, handleSubmit, setValue } = useForm<FormT>({
    defaultValues: {
      code: '',
      date: new Date().toISOString().split('T')[0],
      description: ''
    }
  })

  useEffect(() => {
    generateCode()
  }, [])

  const generateCode = async () => {
    setGenerating(true)
    try {
      const res = await fetch('/api/apps/casandra/stock-opname/generate-code')
      const j = await res.json()
      if (j.success) setValue('code', j.code)
    } catch (e) {
      console.error(e)
    } finally {
      setGenerating(false)
    }
  }

  const onSubmit = async (data: FormT) => {
    setLoading(true)
    try {
      const payload = {
        ...data,
        createdByEmail: userEmail
      }

      const res = await fetch('/api/apps/casandra/stock-opname', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const result = await res.json()
      if (result.success) {
        alert('Form Stock Opname berhasil dibuat. User lain bisa mulai input barang.')
        router.push('/en/apps/casandra/stok/stokopname')
      } else {
        alert('Gagal: ' + result.error)
      }
    } catch (err) {
      console.error(err)
      alert('Terjadi kesalahan saat membuat form.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant='h4' gutterBottom>Buat Form Stock Opname</Typography>
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card sx={{ mb: 2 }}>
          <CardContent>
            <Grid container spacing={2}>
              <Grid item md={4} xs={12}>
                <Controller
                  name='code'
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label='Kode'
                      fullWidth
                      disabled
                      InputProps={{ endAdornment: generating ? <CircularProgress size={18} /> : null }}
                    />
                  )}
                />
              </Grid>
              <Grid item md={4} xs={12}>
                <Controller
                  name='date'
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      type='date'
                      label='Tanggal'
                      fullWidth
                      InputLabelProps={{ shrink: true }}
                    />
                  )}
                />
              </Grid>
              <Grid item md={4} xs={12}>
                <Controller
                  name='description'
                  control={control}
                  render={({ field }) => (
                    <TextField {...field} label='Keterangan' fullWidth />
                  )}
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        <Box sx={{ display: 'flex', gap: 2 }}>
          <Button type='submit' variant='contained' disabled={loading}>
            {loading ? <CircularProgress size={18} /> : 'Simpan Draft'}
          </Button>
          <Button variant='outlined' onClick={() => router.back()}>
            Batal
          </Button>
        </Box>
      </form>
    </Box>
  )
}
