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
  Alert,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip
} from '@mui/material'

type Correction = {
  id: string
  status: string
  correctionNotes: string | null
  correctedBy: { name: string; email: string }
  details: Array<{
    correctedWeight: number
    correctedQuantity: number
    correctionNotes: string | null
    detail: {
      systemWeight: number
      systemQuantity: number
      actualWeight: number | null
      actualQuantity: number | null
      variance: number | null
      stockItem: {
        code: string
        barcode: string
        item_type: { name: string }
        kadar: { code: string }
      }
    }
  }>
}

const ApproveCorrectionDialog = ({ 
  open, 
  onClose, 
  correction,
  onSuccess 
}: { 
  open: boolean
  onClose: () => void
  correction: Correction | null
  onSuccess: () => void
}) => {
  const { data: session } = useSession()
  const userEmail = session?.user?.email

  const [loading, setLoading] = useState(false)
  const [approvalNotes, setApprovalNotes] = useState('')
  const [action, setAction] = useState<'approved' | 'rejected' | null>(null)

  const handleApprove = async () => {
    if (!correction || !userEmail) return

    setLoading(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock-opname/corrections/${correction.id}/approve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          approvedByEmail: userEmail,
          status: 'approved',
          approvalNotes: approvalNotes
        })
      })

      const result = await res.json()

      if (result.success) {
        alert('Koreksi berhasil disetujui')
        onSuccess()
        onClose()
        resetForm()
      } else {
        alert('Gagal menyetujui koreksi: ' + result.error)
      }
    } catch (error) {
      console.error('Error approving correction:', error)
      alert('Terjadi kesalahan saat menyetujui koreksi')
    } finally {
      setLoading(false)
    }
  }

  const handleReject = async () => {
    if (!correction || !userEmail) return

    setLoading(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock-opname/corrections/${correction.id}/approve`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          approvedByEmail: userEmail,
          status: 'rejected',
          approvalNotes: approvalNotes
        })
      })

      const result = await res.json()

      if (result.success) {
        alert('Koreksi berhasil ditolak')
        onSuccess()
        onClose()
        resetForm()
      } else {
        alert('Gagal menolak koreksi: ' + result.error)
      }
    } catch (error) {
      console.error('Error rejecting correction:', error)
      alert('Terjadi kesalahan saat menolak koreksi')
    } finally {
      setLoading(false)
    }
  }

  const resetForm = () => {
    setApprovalNotes('')
    setAction(null)
  }

  if (!correction) return null

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>Persetujuan Koreksi Stok</DialogTitle>
      <DialogContent>
        <Box sx={{ mt: 2 }}>
          <Typography variant="h6" gutterBottom>
            Permintaan Koreksi oleh: {correction.correctedBy.name}
          </Typography>
          
          {correction.correctionNotes && (
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2">
                <strong>Alasan koreksi:</strong> {correction.correctionNotes}
              </Typography>
            </Alert>
          )}

          <Typography variant="subtitle1" gutterBottom>
            Detail Koreksi:
          </Typography>

          <TableContainer component={Paper} sx={{ mb: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Barang</TableCell>
                  <TableCell align="right">Sistem (g)</TableCell>
                  <TableCell align="right">Aktual (g)</TableCell>
                  <TableCell align="right">Koreksi (g)</TableCell>
                  <TableCell>Keterangan</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {correction.details.map((correctionDetail, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <Box>
                        <Typography variant="body2">
                          {correctionDetail.detail.stockItem.code}
                        </Typography>
                        <Typography variant="caption" color="textSecondary">
                          {correctionDetail.detail.stockItem.item_type.name} • {correctionDetail.detail.stockItem.kadar.code}
                        </Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      {Number(correctionDetail.detail.systemWeight).toLocaleString('id-ID')}
                    </TableCell>
                    <TableCell align="right">
                      {correctionDetail.detail.actualWeight 
                        ? Number(correctionDetail.detail.actualWeight).toLocaleString('id-ID')
                        : '-'
                      }
                    </TableCell>
                    <TableCell align="right">
                      <Chip 
                        label={correctionDetail.correctedWeight.toLocaleString('id-ID')}
                        color={correctionDetail.correctedWeight === correctionDetail.detail.systemWeight ? 'default' : 'primary'}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="caption">
                        {correctionDetail.correctionNotes || 'Tidak ada keterangan'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          <TextField
            label="Catatan Persetujuan"
            multiline
            rows={3}
            fullWidth
            value={approvalNotes}
            onChange={(e) => setApprovalNotes(e.target.value)}
            placeholder="Berikan catatan untuk persetujuan/penolakan..."
          />

          <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
            Setelah disetujui, sistem akan secara otomatis menyesuaikan stok berdasarkan nilai koreksi.
          </Typography>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button 
          onClick={() => setAction('rejected')}
          variant="outlined"
          color="error"
          disabled={loading}
        >
          Tolak
        </Button>
        <Button 
          onClick={() => setAction('approved')}
          variant="contained"
          color="success"
          disabled={loading}
        >
          Setujui
        </Button>
      </DialogActions>

      {/* Confirmation Dialogs */}
      <Dialog open={action === 'approved'} onClose={() => setAction(null)}>
        <DialogTitle>Konfirmasi Persetujuan</DialogTitle>
        <DialogContent>
          <Typography>
            Apakah Anda yakin ingin menyetujui koreksi ini? Stok akan disesuaikan secara otomatis.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAction(null)}>Batal</Button>
          <Button onClick={handleApprove} variant="contained" color="success">
            {loading ? <CircularProgress size={20} /> : 'Ya, Setujui'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={action === 'rejected'} onClose={() => setAction(null)}>
        <DialogTitle>Konfirmasi Penolakan</DialogTitle>
        <DialogContent>
          <Typography>
            Apakah Anda yakin ingin menolak koreksi ini?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAction(null)}>Batal</Button>
          <Button onClick={handleReject} variant="contained" color="error">
            {loading ? <CircularProgress size={20} /> : 'Ya, Tolak'}
          </Button>
        </DialogActions>
      </Dialog>
    </Dialog>
  )
}

export default ApproveCorrectionDialog
