'use client'

import { useState } from 'react'
import { useSession } from 'next-auth/react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Box,
  CircularProgress,
  Alert
} from '@mui/material'

type StockOpname = {
  id: string
  code: string
  status: string
  adjustmentRequired: boolean
  adjustmentRequested: boolean
  totalQuantity: number
  actualTotalQuantity: number
  details: Array<{
    variance: number | null
  }>
}

const RequestCorrectionDialog = ({ 
  open, 
  onClose, 
  stockOpname,
  onSuccess 
}: { 
  open: boolean
  onClose: () => void
  stockOpname: StockOpname | null
  onSuccess: () => void
}) => {
  const { data: session } = useSession()
  const userEmail = session?.user?.email

  const [loading, setLoading] = useState(false)
  const [correctionNotes, setCorrectionNotes] = useState('')

  const handleSubmit = async () => {
    if (!stockOpname || !userEmail) return

    setLoading(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock-opname/${stockOpname.id}/request-correction`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requestedByEmail: userEmail,
          correctionNotes: correctionNotes
        })
      })

      const result = await res.json()

      if (result.success) {
        alert('Permintaan koreksi berhasil diajukan')
        onSuccess()
        onClose()
        setCorrectionNotes('')
      } else {
        alert('Gagal mengajukan permintaan koreksi: ' + result.error)
      }
    } catch (error) {
      console.error('Error requesting correction:', error)
      alert('Terjadi kesalahan saat mengajukan permintaan koreksi')
    } finally {
      setLoading(false)
    }
  }

  if (!stockOpname) return null

  // Calculate variance summary
  const itemsWithVariance = stockOpname.details.filter(d => d.variance !== null && d.variance !== 0).length
  const totalVariance = stockOpname.details.reduce((sum, d) => sum + (d.variance || 0), 0)

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Ajukan Permintaan Koreksi Stok</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 2 }}>
          <Typography variant="h6" gutterBottom>
            Stok Opname: {stockOpname.code}
          </Typography>
          
          <Alert severity="info" sx={{ mb: 2 }}>
            <Typography variant="body2">
              Total barang dengan selisih: {itemsWithVariance} dari {stockOpname.details.length} barang
            </Typography>
            <Typography variant="body2">
              Total selisih berat: {totalVariance.toLocaleString('id-ID')} gram
            </Typography>
          </Alert>

          <TextField
            label="Alasan Koreksi"
            multiline
            rows={4}
            fullWidth
            value={correctionNotes}
            onChange={(e) => setCorrectionNotes(e.target.value)}
            placeholder="Jelaskan alasan permintaan koreksi..."
            sx={{ mt: 2 }}
          />

          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            Permintaan koreksi akan dikirim ke owner untuk persetujuan. Setelah disetujui, 
            sistem akan secara otomatis menyesuaikan stok berdasarkan hasil opname.
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button 
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || !correctionNotes.trim()}
        >
          {loading ? <CircularProgress size={20} /> : 'Ajukan Permintaan'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default RequestCorrectionDialog
