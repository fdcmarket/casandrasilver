'use client'

import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Paper from '@mui/material/Paper'

interface PaymentHistoryModalProps {
  open: boolean
  handleClose: () => void
  receivable: any
}

const PaymentHistoryModal = ({ open, handleClose, receivable }: PaymentHistoryModalProps) => {
  if (!receivable) return null

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: {
          minHeight: '500px'
        }
      }}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Typography variant="h6">
            History Pembayaran - {receivable.code}
          </Typography>
          <IconButton onClick={handleClose}>
            <i className='tabler-x' />
          </IconButton>
        </Box>
        <Typography variant="body2" color="text.secondary">
          Customer: {receivable.customer?.name}
        </Typography>
      </DialogTitle>

      <DialogContent>
        {/* Summary */}
        <Box sx={{ mb: 4, p: 3, bgcolor: 'action.hover', borderRadius: 1 }}>
          <Box display="flex" justifyContent="space-between" flexWrap="wrap" gap={2}>
            <Box>
              <Typography variant="body2" color="text.secondary">Total Piutang</Typography>
              <Typography variant="h6" fontWeight="bold">
                {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(receivable.amount)}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">Total Dibayar</Typography>
              <Typography variant="h6" color="success.main" fontWeight="bold">
                {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(receivable.totalPaid)}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">Sisa Piutang</Typography>
              <Typography 
                variant="h6" 
                color={receivable.remainingAmount > 0 ? "error.main" : "success.main"} 
                fontWeight="bold"
              >
                {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(receivable.remainingAmount)}
              </Typography>
            </Box>
          </Box>
        </Box>

        <Divider sx={{ mb: 3 }} />

        {/* Payment History Table */}
        <Typography variant="h6" gutterBottom>
          Riwayat Pembayaran
        </Typography>

        {receivable.payments.length === 0 ? (
          <Box textAlign="center" py={4}>
            <i className='tabler-clock text-4xl text-textSecondary mb-2' />
            <Typography variant="body1" color="text.secondary">
              Belum ada pembayaran
            </Typography>
          </Box>
        ) : (
          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Tanggal</TableCell>
                  <TableCell>Jumlah Bayar</TableCell>
                  <TableCell>Keterangan</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {receivable.payments.map((payment: any) => (
                  <TableRow key={payment.id}>
                    <TableCell>
                      {new Date(payment.payment_date).toLocaleDateString('id-ID', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </TableCell>
                    <TableCell>
                      <Typography fontWeight="bold" color="success.main">
                        {new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(payment.amount_paid)}
                      </Typography>
                    </TableCell>
                    <TableCell>{payment.note || '-'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button onClick={handleClose} variant='tonal'>
          Tutup
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default PaymentHistoryModal