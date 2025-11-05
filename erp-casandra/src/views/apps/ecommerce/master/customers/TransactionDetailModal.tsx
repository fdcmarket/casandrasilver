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
import Chip from '@mui/material/Chip'

interface TransactionDetailModalProps {
  open: boolean
  handleClose: () => void
  transaction: any
}

const TransactionDetailModal = ({ open, handleClose, transaction }: TransactionDetailModalProps) => {
  if (!transaction) return null

  const getStatusChip = (status: string) => {
    const statusConfig: { [key: string]: { color: 'success' | 'warning' | 'error' | 'info', label: string } } = {
      'Completed': { color: 'success', label: 'Selesai' },
      'Paid': { color: 'success', label: 'Lunas' },
      'Pending': { color: 'warning', label: 'Pending' },
      'Cancelled': { color: 'error', label: 'Dibatalkan' },
      'Processing': { color: 'info', label: 'Diproses' }
    }

    const config = statusConfig[status] || { color: 'info', label: status }
    
    return (
      <Chip 
        label={config.label} 
        color={config.color} 
        size="small" 
      />
    )
  }

  const getPaymentChip = (paymentType: string) => {
    const paymentConfig: { [key: string]: { color: 'success' | 'primary' | 'secondary', label: string } } = {
      'Cash': { color: 'success', label: 'Tunai' },
      'Transfer': { color: 'primary', label: 'Transfer' },
      'Credit': { color: 'secondary', label: 'Kredit' }
    }

    const config = paymentConfig[paymentType] || { color: 'primary', label: paymentType }
    
    return (
      <Chip 
        label={config.label} 
        color={config.color} 
        size="small" 
        variant="outlined"
      />
    )
  }

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          minHeight: '600px'
        }
      }}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Typography variant="h6">
            Detail Transaksi - {transaction.code}
          </Typography>
          <IconButton onClick={handleClose}>
            <i className='tabler-x' />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        {/* Transaction Summary */}
        <Box sx={{ mb: 4 }}>
          <Box display="grid" gridTemplateColumns="repeat(auto-fit, minmax(200px, 1fr))" gap={3} mb={3}>
            <Box>
              <Typography variant="body2" color="text.secondary">Tanggal Transaksi</Typography>
              <Typography variant="body1" fontWeight="bold">
                {new Date(transaction.date).toLocaleDateString('id-ID', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </Typography>
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">Status</Typography>
              {getStatusChip(transaction.status)}
            </Box>
            <Box>
              <Typography variant="body2" color="text.secondary">Metode Pembayaran</Typography>
              {getPaymentChip(transaction.paymentType)}
            </Box>
            {transaction.bank && (
              <Box>
                <Typography variant="body2" color="text.secondary">Bank</Typography>
                <Typography variant="body1" fontWeight="bold">
                  {transaction.bank}
                </Typography>
              </Box>
            )}
          </Box>

          <Divider />
        </Box>

        {/* Items Table */}
        <Typography variant="h6" gutterBottom>
          Daftar Item ({transaction.totalItems} item)
        </Typography>

        <TableContainer component={Paper} variant="outlined" sx={{ mb: 4 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Kode Item</TableCell>
                <TableCell>Jenis</TableCell>
                <TableCell>Kadar</TableCell>
                <TableCell align="right">Berat (g)</TableCell>
                <TableCell align="right">Qty</TableCell>
                <TableCell align="right">Harga</TableCell>
                <TableCell align="right">Biaya Potong</TableCell>
                <TableCell align="right">Subtotal</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {transaction.items.map((item: any) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Typography variant="body2" fontWeight="medium">
                      {item.itemCode || '-'}
                    </Typography>
                  </TableCell>
                  <TableCell>{item.itemType || '-'}</TableCell>
                  <TableCell>
                    {item.kadar ? `${item.kadar}K` : '-'}
                  </TableCell>
                  <TableCell align="right">
                    {item.weight ? item.weight.toFixed(2) : '-'}
                  </TableCell>
                  <TableCell align="right">{item.quantity}</TableCell>
                  <TableCell align="right">
                    {new Intl.NumberFormat('id-ID', {
                      style: 'currency',
                      currency: 'IDR'
                    }).format(item.price)}
                  </TableCell>
                  <TableCell align="right">
                    {item.cutting_fee > 0 ? (
                      new Intl.NumberFormat('id-ID', {
                        style: 'currency',
                        currency: 'IDR'
                      }).format(item.cutting_fee)
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell align="right">
                    <Typography fontWeight="bold">
                      {new Intl.NumberFormat('id-ID', {
                        style: 'currency',
                        currency: 'IDR'
                      }).format(item.subtotal)}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Payment Summary */}
        <Box sx={{ p: 3, bgcolor: 'action.hover', borderRadius: 1 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="body2">Total Belanja:</Typography>
            <Typography variant="h6" fontWeight="bold">
              {new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR'
              }).format(transaction.totalAmount)}
            </Typography>
          </Box>

          {transaction.discount > 0 && (
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="body2" color="error.main">
                Diskon:
              </Typography>
              <Typography variant="body1" color="error.main" fontWeight="bold">
                - {new Intl.NumberFormat('id-ID', {
                  style: 'currency',
                  currency: 'IDR'
                }).format(transaction.discount)}
              </Typography>
            </Box>
          )}

          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="body2">Total Bayar:</Typography>
            <Typography variant="h6" fontWeight="bold" color="primary.main">
              {new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR'
              }).format(transaction.totalAmount - transaction.discount)}
            </Typography>
          </Box>

          <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
            <Typography variant="body2">Dibayar:</Typography>
            <Typography variant="body1" color="success.main" fontWeight="bold">
              {new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR'
              }).format(transaction.paidAmount)}
            </Typography>
          </Box>

          {transaction.changeAmount > 0 && (
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="body2">Kembalian:</Typography>
              <Typography variant="body1" color="info.main" fontWeight="bold">
                {new Intl.NumberFormat('id-ID', {
                  style: 'currency',
                  currency: 'IDR'
                }).format(transaction.changeAmount)}
              </Typography>
            </Box>
          )}
        </Box>

        {transaction.paymentDate && (
          <Box sx={{ mt: 2, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Tanggal Pembayaran: {new Date(transaction.paymentDate).toLocaleDateString('id-ID')}
            </Typography>
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button 
          onClick={handleClose} 
          variant='tonal'
          startIcon={<i className='tabler-arrow-left' />}
        >
          Kembali
        </Button>
        <Button 
          variant='contained'
          startIcon={<i className='tabler-printer' />}
        >
          Cetak Struk
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default TransactionDetailModal