'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useForm, Controller } from 'react-hook-form'
import { useRouter } from 'next/navigation'
import {
  Button,
  TextField,
  Typography,
  Box,
  CircularProgress,
  Card,
  CardContent,
  Grid
} from '@mui/material'

type StockOpnameForm = {
  code: string
  date: string
  notes: string
}

const CreateStockOpnameForm = () => {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const router = useRouter()

  const [loading, setLoading] = useState(false)
  const [generatingCode, setGeneratingCode] = useState(false)

  const { control, handleSubmit, setValue } = useForm<StockOpnameForm>({
    defaultValues: {
      code: '',
      date: new Date().toISOString().split('T')[0],
      notes: ''
    }
  })

  // Generate code on component mount
  useEffect(() => {
    generateCode()
  }, [])

  const generateCode = async () => {
    setGeneratingCode(true)
    try {
      const res = await fetch('/api/apps/casandra/stock-opname/generate-code')
      const result = await res.json()
      
      if (result.success) {
        setValue('code', result.code)
      }
    } catch (error) {
      console.error('Error generating code:', error)
    } finally {
      setGeneratingCode(false)
    }
  }

  const onSubmit = async (data: StockOpnameForm) => {
    setLoading(true)
    try {
      const payload = {
        ...data,
        createdByEmail: userEmail
      }

      const res = await fetch('/api/apps/casandra/stock-opname', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      })

      const result = await res.json()

      if (result.success) {
        alert('Stok opname berhasil dibuat')
        router.push('/en/apps/casandra/stok/stok-opname')
      } else {
        alert('Gagal membuat stok opname: ' + result.error)
      }
    } catch (error) {
      console.error('Error submitting stock opname:', error)
      alert('Terjadi kesalahan saat menyimpan stok opname')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant='h4' gutterBottom>
        Buat Stok Opname Baru
      </Typography>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Grid container spacing={3}>
              <Grid item xs={12} md={4}>
                <Controller
                  name='code'
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label='Kode Stok Opname'
                      fullWidth
                      disabled
                      InputProps={{
                        endAdornment: generatingCode && <CircularProgress size={20} />
                      }}
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12} md={4}>
                <Controller
                  name='date'
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      type='date'
                      label='Tanggal Opname'
                      InputLabelProps={{ shrink: true }}
                      fullWidth
                    />
                  )}
                />
              </Grid>
              <Grid item xs={12}>
                <Controller
                  name='notes'
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      label='Catatan'
                      multiline
                      rows={3}
                      fullWidth
                      placeholder='Catatan untuk stok opname...'
                    />
                  )}
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        <Box sx={{ mt: 3, display: 'flex', gap: 2 }}>
          <Button 
            type='submit' 
            variant='contained' 
            disabled={loading}
            size='large'
          >
            {loading ? <CircularProgress size={20} /> : 'Buat Stok Opname'}
          </Button>
          <Button 
            type='button' 
            variant='outlined' 
            color='error'
            onClick={() => router.back()}
          >
            Batal
          </Button>
        </Box>
      </form>
    </Box>
  )
}

export default CreateStockOpnameForm
