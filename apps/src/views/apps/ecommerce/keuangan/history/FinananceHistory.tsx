'use client'

import React, { useEffect, useState } from 'react'
import {
  Card,
  CardHeader,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  CircularProgress,
  TextField,
  Box,
  Divider,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material'
import { Visibility, CalendarToday } from '@mui/icons-material'
import dayjs from 'dayjs'
import axios from 'axios'

type DailyFinance = {
  date: string
  uangAwal: number
  totalPembelian: number
  totalPenjualan: number
  totalPemasukan: number
  totalPengeluaran: number
  totalOngkos: number
  uangAkhir: number
}

type TransactionDetail = {
  id: string
  type: 'PEMBELIAN' | 'PENJUALAN' | 'PEMASUKAN' | 'PENGELUARAN' | 'ONGKOS'
  description: string
  amount: number
  code?: string
  time?: string
}

type ApiResponse = {
  data: DailyFinance[]
  pagination: {
    page: number
    limit: number
    totalCount: number
    totalPages: number
  }
}

type TransactionDetailResponse = {
  date: string
  totalTransactions: number
  transactions: TransactionDetail[]
}

const FinanceHistoryTable = () => {
  const [data, setData] = useState<DailyFinance[]>([])
  const [loading, setLoading] = useState(false)
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [totalCount, setTotalCount] = useState(0)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState('')
  const [transactionDetails, setTransactionDetails] = useState<TransactionDetail[]>([]) // ✅ Inisialisasi sebagai array kosong
  const [detailLoading, setDetailLoading] = useState(false)

  // Set default date range to last 1 month
  useEffect(() => {
    const end = dayjs().format('YYYY-MM-DD')
    const start = dayjs().subtract(1, 'month').format('YYYY-MM-DD')
    setStartDate(start)
    setEndDate(end)
  }, [])

  const fetchData = async () => {
    if (!startDate || !endDate) return
    
    setLoading(true)
    try {
      const params: any = {
        page: page + 1,
        limit: rowsPerPage
      }
      
      if (startDate && endDate) {
        params.startDate = startDate
        params.endDate = endDate
      }
      
      const res = await axios.get<ApiResponse>('/api/apps/casandra/finance/history', { params })
      
      if (res.data) {
        setData(res.data.data || [])
        setTotalCount(res.data.pagination?.totalCount || 0)
      }
    } catch (error) {
      console.error('Error fetching finance history', error)
      setData([])
      setTotalCount(0)
    } finally {
      setLoading(false)
    }
  }

  const fetchTransactionDetails = async (date: string) => {
    setDetailLoading(true)
    setTransactionDetails([]) // ✅ Reset ke array kosong sebelum fetch data baru
    
    try {
      const res = await axios.get<TransactionDetailResponse>(
        '/api/apps/casandra/finance/history/detail', 
        { params: { date } }
      )
      
      if (res.data && res.data.transactions) {
        setTransactionDetails(res.data.transactions) // ✅ Set dengan data dari API
      } else {
        setTransactionDetails([]) // ✅ Set array kosong jika tidak ada data
      }
    } catch (error) {
      console.error('Error fetching transaction details', error)
      setTransactionDetails([]) // ✅ Set array kosong jika error
    } finally {
      setDetailLoading(false)
    }
  }

  const handleViewDetails = async (date: string) => {
    setSelectedDate(date)
    setDetailDialogOpen(true)
    await fetchTransactionDetails(date)
  }

  const handleCloseDetailDialog = () => {
    setDetailDialogOpen(false)
    setSelectedDate('')
    setTransactionDetails([]) // ✅ Reset ke array kosong saat dialog ditutup
  }

  useEffect(() => {
    fetchData()
  }, [page, rowsPerPage, startDate, endDate])

  const handleChangePage = (event: unknown, newPage: number) => {
    setPage(newPage)
  }

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newRowsPerPage = parseInt(event.target.value, 10)
    setRowsPerPage(newRowsPerPage)
    setPage(0)
  }

  const formatRupiah = (num: number) =>
    new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(num)

  const getTransactionTypeColor = (type: TransactionDetail['type']) => {
    switch (type) {
      case 'PENJUALAN':
      case 'PEMASUKAN':
        return 'success.main'
      case 'PEMBELIAN':
      case 'PENGELUARAN':
        return 'error.main'
      case 'ONGKOS':
        return 'warning.main'
      default:
        return 'text.primary'
    }
  }

  const getTransactionTypeLabel = (type: TransactionDetail['type']) => {
    switch (type) {
      case 'PEMBELIAN': return 'Pembelian'
      case 'PENJUALAN': return 'Penjualan'
      case 'PEMASUKAN': return 'Pemasukan'
      case 'PENGELUARAN': return 'Pengeluaran'
      case 'ONGKOS': return 'Ongkos'
      default: return type
    }
  }

  return (
    <>
      <Card>
        <CardHeader
          title='Histori Keuangan Harian'
          subheader='Rekap pemasukan, pengeluaran, dan saldo akhir per hari'
        />
        <Divider />

        <CardContent>
          {/* Filter tanggal */}
          <Box display='flex' gap={2} mb={3} flexWrap='wrap' alignItems='center'>
            <TextField
              label='Dari tanggal'
              type='date'
              size='small'
              value={startDate}
              onChange={e => setStartDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <TextField
              label='Sampai tanggal'
              type='date'
              size='small'
              value={endDate}
              onChange={e => setEndDate(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
            <Button
              variant='outlined'
              startIcon={<CalendarToday />}
              onClick={() => {
                const end = dayjs().format('YYYY-MM-DD')
                const start = dayjs().subtract(1, 'month').format('YYYY-MM-DD')
                setStartDate(start)
                setEndDate(end)
              }}
            >
              1 Bulan Terakhir
            </Button>
          </Box>

          {/* Tabel utama */}
          {loading ? (
            <Box display='flex' justifyContent='center' alignItems='center' py={6}>
              <CircularProgress />
            </Box>
          ) : (
            <>
              <TableContainer>
                <Table size='small'>
                  <TableHead>
                    <TableRow>
                      <TableCell>Tanggal</TableCell>
                      <TableCell align='right'>Uang Awal</TableCell>
                      <TableCell align='right'>Pembelian</TableCell>
                      <TableCell align='right'>Penjualan</TableCell>
                      <TableCell align='right'>Pemasukan</TableCell>
                      <TableCell align='right'>Pengeluaran</TableCell>
                      <TableCell align='right'>Ongkos</TableCell>
                      <TableCell align='right'>Uang Akhir</TableCell>
                      <TableCell align='center'>Aksi</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={9} align='center' sx={{ py: 3 }}>
                          <Typography variant='body2' color='textSecondary'>
                            Tidak ada data untuk ditampilkan
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      data.map((row, index) => (
                        <TableRow key={`${row.date}-${index}`} hover>
                          <TableCell>
                            <Typography variant='body2'>
                              {dayjs(row.date).format('DD MMM YYYY')}
                            </Typography>
                          </TableCell>
                          <TableCell align='right'>
                            <Typography variant='body2'>
                              {formatRupiah(row.uangAwal)}
                            </Typography>
                          </TableCell>
                          <TableCell align='right'>
                            <Typography 
                              variant='body2' 
                              color={row.totalPembelian > 0 ? 'error.main' : 'text.primary'}
                            >
                              {formatRupiah(row.totalPembelian)}
                            </Typography>
                          </TableCell>
                          <TableCell align='right'>
                            <Typography 
                              variant='body2' 
                              color={row.totalPenjualan > 0 ? 'success.main' : 'text.primary'}
                            >
                              {formatRupiah(row.totalPenjualan)}
                            </Typography>
                          </TableCell>
                          <TableCell align='right'>
                            <Typography 
                              variant='body2' 
                              color={row.totalPemasukan > 0 ? 'success.main' : 'text.primary'}
                            >
                              {formatRupiah(row.totalPemasukan)}
                            </Typography>
                          </TableCell>
                          <TableCell align='right'>
                            <Typography 
                              variant='body2' 
                              color={row.totalPengeluaran > 0 ? 'error.main' : 'text.primary'}
                            >
                              {formatRupiah(row.totalPengeluaran)}
                            </Typography>
                          </TableCell>
                          <TableCell align='right'>
                            <Typography variant='body2'>
                              {formatRupiah(row.totalOngkos)}
                            </Typography>
                          </TableCell>
                          <TableCell align='right'>
                            <Typography 
                              variant='body2' 
                              fontWeight='bold'
                              color={row.uangAkhir >= 0 ? 'primary.main' : 'error.main'}
                            >
                              {formatRupiah(row.uangAkhir)}
                            </Typography>
                          </TableCell>
                          <TableCell align='center'>
                            <IconButton
                              size='small'
                              color='primary'
                              onClick={() => handleViewDetails(row.date)}
                              title='Lihat Detail Transaksi'
                            >
                              <Visibility />
                            </IconButton>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>

              <TablePagination
                component='div'
                count={totalCount}
                page={page}
                onPageChange={handleChangePage}
                rowsPerPage={rowsPerPage}
                onRowsPerPageChange={handleChangeRowsPerPage}
                rowsPerPageOptions={[5, 10, 25, 50]}
                labelRowsPerPage='Baris per halaman:'
                labelDisplayedRows={({ from, to, count }) => 
                  `${from}-${to} dari ${count !== -1 ? count : `lebih dari ${to}`}`
                }
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Dialog Detail Transaksi */}
      <Dialog
        open={detailDialogOpen}
        onClose={handleCloseDetailDialog}
        maxWidth='md'
        fullWidth
      >
        <DialogTitle>
          Detail Transaksi - {selectedDate && dayjs(selectedDate).format('DD MMMM YYYY')}
        </DialogTitle>
        <DialogContent>
          {detailLoading ? (
            <Box display='flex' justifyContent='center' alignItems='center' py={4}>
              <CircularProgress />
            </Box>
          ) : transactionDetails.length === 0 ? (
            <Typography variant='body2' color='textSecondary' textAlign='center' py={2}>
              Tidak ada detail transaksi untuk tanggal ini
            </Typography>
          ) : (
            <TableContainer>
              <Table size='small'>
                <TableHead>
                  <TableRow>
                    <TableCell>Jenis</TableCell>
                    <TableCell>Deskripsi</TableCell>
                    <TableCell>Kode</TableCell>
                    <TableCell>Waktu</TableCell>
                    <TableCell align='right'>Jumlah</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {transactionDetails.map((detail) => (
                    <TableRow key={detail.id} hover>
                      <TableCell>
                        <Typography
                          variant='body2'
                          color={getTransactionTypeColor(detail.type)}
                          fontWeight='bold'
                        >
                          {getTransactionTypeLabel(detail.type)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant='body2'>
                          {detail.description}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant='body2' color='textSecondary'>
                          {detail.code || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant='body2' color='textSecondary'>
                          {detail.time || '-'}
                        </Typography>
                      </TableCell>
                      <TableCell align='right'>
                        <Typography
                          variant='body2'
                          color={getTransactionTypeColor(detail.type)}
                          fontWeight='bold'
                        >
                          {formatRupiah(detail.amount)}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseDetailDialog}>Tutup</Button>
        </DialogActions>
      </Dialog>
    </>
  )
}

export default FinanceHistoryTable
