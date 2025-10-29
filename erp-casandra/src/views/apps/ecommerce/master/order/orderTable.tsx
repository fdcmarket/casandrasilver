'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import Dialog from '@mui/material/Dialog'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Chip from '@mui/material/Chip'
import Menu from '@mui/material/Menu'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import tableStyles from '@core/styles/table.module.css'
import AddOrderDrawer from './addOrderDrawer'

type OrderResponse = {
  id: string
  code: string
  date: string
  description?: string
  dpAmount: number
  totalAmount: number
  remainingAmount: number
  status: string
  created_at: string
  paymentDate?: string
  customer: { id: string; name: string; phone: string }
  createdBy: { id: string; name: string; email: string }
}

type PaymentType = {
  id: string
  code: string
  name: string
  isTransfer: boolean
}

type Bank = {
  id: string
  code: string
  name: string
  accountNo: string
  accountName: string
  paymentTypeId: string
}

const columnHelper = createColumnHelper<OrderResponse>()

const OrderListTable = () => {
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState<OrderResponse | null>(null)
  const [paymentAmount, setPaymentAmount] = useState(0)
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
  const [paymentTypeId, setPaymentTypeId] = useState('')
  const [bankId, setBankId] = useState('')
  const [isProcessingPayment, setIsProcessingPayment] = useState(false)
  const [data, setData] = useState<OrderResponse[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [paginationState, setPaginationState] = useState({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])
  const [statusFilter, setStatusFilter] = useState('')
  const [addDrawerOpen, setAddDrawerOpen] = useState(false)
  
  // State untuk payment types dan banks
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([])
  const [banks, setBanks] = useState<Bank[]>([])
  const [selectedPaymentType, setSelectedPaymentType] = useState<PaymentType | null>(null)
  
  // State untuk print menu
  const [printMenuAnchor, setPrintMenuAnchor] = useState<null | HTMLElement>(null)
  const [selectedOrderForPrint, setSelectedOrderForPrint] = useState<OrderResponse | null>(null)

  const { lang: locale } = useParams()
  const router = useRouter()

  const statusOptions = [
    { value: '', label: 'Semua Status' },
    { value: 'antrian', label: 'Antrian' },
    { value: 'lunas', label: 'Lunas' },
    { value: 'batal', label: 'Batal' }
  ]

  // Fetch payment types
  const fetchPaymentTypes = async () => {
    try {
      const res = await fetch('/api/apps/casandra/master/jenis-pembayaran')
      const result = await res.json()
      
      if (result.success) {
        setPaymentTypes(result.data)
      }
    } catch (error) {
      console.error('Error fetching payment types:', error)
    }
  }

  // Fetch banks by payment type
  const fetchBanksByPaymentType = async (paymentTypeId: string) => {
    try {
      const res = await fetch(`/api/apps/casandra/master/bank?paymentTypeId=${paymentTypeId}`)
      const result = await res.json()
      
      if (result.success) {
        setBanks(result.data)
      }
    } catch (error) {
      console.error('Error fetching banks:', error)
    }
  }

  // Effect untuk payment type change
  useEffect(() => {
    if (paymentTypeId) {
      const paymentType = paymentTypes.find(pt => pt.id === paymentTypeId)
      setSelectedPaymentType(paymentType || null)
      
      if (paymentType?.isTransfer) {
        fetchBanksByPaymentType(paymentTypeId)
      } else {
        setBanks([])
        setBankId('')
      }
    } else {
      setSelectedPaymentType(null)
      setBanks([])
      setBankId('')
    }
  }, [paymentTypeId, paymentTypes])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'antrian': return 'warning'
      case 'lunas': return 'success'
      case 'batal': return 'error'
      default: return 'default'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'antrian': return 'Antrian'
      case 'lunas': return 'Lunas'
      case 'batal': return 'Batal'
      default: return status
    }
  }

  // Fetch data function
  const fetchData = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: (paginationState.pageIndex + 1).toString(),
        limit: paginationState.pageSize.toString(),
        sortBy: sorting[0]?.id || 'created_at',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
        status: statusFilter
      })

      const res = await fetch(`/api/apps/casandra/order/list?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      alert('Gagal memuat data pesanan')
    } finally {
      setIsLoading(false)
    }
  }

  // Fungsi untuk membuka dialog payment
  const handlePaymentClick = (order: OrderResponse) => {
    setSelectedOrder(order)
    setPaymentAmount(Number(order.remainingAmount))
    setPaymentDate(new Date().toISOString().split('T')[0])
    setPaymentTypeId('')
    setBankId('')
    setPaymentDialogOpen(true)
    
    // Load payment types jika belum diload
    if (paymentTypes.length === 0) {
      fetchPaymentTypes()
    }
  }

  // Fungsi untuk proses payment
// Dalam processPayment function, tambahkan error handling
const processPayment = async () => {
  if (!selectedOrder) return

  // Validasi pembayaran
  if (!paymentTypeId) {
    alert('Pilih jenis pembayaran terlebih dahulu')
    return
  }

  const paymentType = paymentTypes.find(pt => pt.id === paymentTypeId)
  if (paymentType?.isTransfer && !bankId) {
    alert('Bank harus dipilih untuk pembayaran transfer')
    return
  }

  if (paymentAmount <= 0) {
    alert('Masukkan jumlah pembayaran')
    return
  }

  if (paymentAmount > selectedOrder.remainingAmount) {
    alert('Jumlah pembayaran melebihi sisa pembayaran')
    return
  }

  setIsProcessingPayment(true)
  try {
    const res = await fetch(`/api/apps/casandra/order/${selectedOrder.id}/payment`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        paymentAmount: paymentAmount,
        paymentDate: paymentDate,
        paymentTypeId: paymentTypeId,
        bankId: bankId || null
      })
    })

    // Handle non-JSON responses
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`)
    }

    const result = await res.json()

    if (result.success) {
      alert('Pembayaran berhasil diproses')
      setPaymentDialogOpen(false)
      // Reset form
      setPaymentTypeId('')
      setBankId('')
      setPaymentAmount(0)
      fetchData() // Refresh data
    } else {
      alert('Gagal memproses pembayaran: ' + result.error)
    }
  } catch (error) {
    console.error('Error processing payment:', error)
    alert('Terjadi kesalahan saat memproses pembayaran')
  } finally {
    setIsProcessingPayment(false)
  }
}

  // Fungsi untuk handle print
  const handlePrintClick = (event: React.MouseEvent<HTMLElement>, order: OrderResponse) => {
    setSelectedOrderForPrint(order)
    setPrintMenuAnchor(event.currentTarget)
  }

  const handlePrintMenuClose = () => {
    setPrintMenuAnchor(null)
    setSelectedOrderForPrint(null)
  }

  const handlePrint = (type: 'order' | 'pelunasan') => {
    if (!selectedOrderForPrint) return

    const url = `/api/apps/casandra/order/${selectedOrderForPrint.id}/print${type === 'pelunasan' ? '?type=pelunasan' : ''}`
    window.open(url, '_blank')
    handlePrintMenuClose()
  }

  useEffect(() => {
    fetchData()
    fetchPaymentTypes() // Load payment types on component mount
  }, [paginationState.pageIndex, paginationState.pageSize, sorting, statusFilter])

  const handleStatusUpdate = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/apps/casandra/order/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus })
      })

      const result = await res.json()

      if (result.success) {
        alert('Status berhasil diupdate')
        fetchData()
      } else {
        alert('Gagal update status: ' + result.error)
      }
    } catch (error) {
      console.error('Error updating status:', error)
      alert('Terjadi kesalahan saat update status')
    }
  }

  const columns = useMemo(() => [
    columnHelper.accessor('date', {
      header: 'Tanggal Pesanan',
      cell: ({ row }) => (
        <Typography>
          {new Date(row.original.date).toLocaleDateString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('code', {
      header: 'No Pesanan',
      cell: ({ row }) => (
        <Typography className='font-medium'>
          {row.original.code}
        </Typography>
      )
    }),
    columnHelper.accessor('description', {
      header: 'Keterangan Barang',
      cell: ({ row }) => (
        <Typography>
          {row.original.description || '-'}
        </Typography>
      )
    }),
    columnHelper.accessor('dpAmount', {
      header: 'DP',
      cell: ({ row }) => (
        <Typography>
          Rp {row.original.dpAmount.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('totalAmount', {
      header: 'Total Harga',
      cell: ({ row }) => (
        <Typography>
          Rp {row.original.totalAmount.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('remainingAmount', {
      header: 'Sisa',
      cell: ({ row }) => (
        <Typography color={row.original.remainingAmount > 0 ? 'error.main' : 'success.main'}>
          Rp {row.original.remainingAmount.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ row }) => (
        <Chip
          label={getStatusLabel(row.original.status)}
          color={getStatusColor(row.original.status) as any}
          variant="filled"
          size="small"
        />
      )
    }),
    columnHelper.accessor('createdBy.name', {
      header: 'Operator',
      cell: ({ row }) => (
        <Typography>
          {row.original.createdBy?.name || '-'}
        </Typography>
      )
    }),
    columnHelper.accessor('paymentDate', {
        header: 'Tanggal Pelunasan',
        cell: ({ row }) => (
          <Typography>
            {row.original.paymentDate 
              ? new Date(row.original.paymentDate).toLocaleDateString('id-ID')
              : '-'
            }
          </Typography>
        )
      }),
    {
        id: 'actions',
        header: 'Aksi',
        cell: ({ row }) => (
          <div className='flex items-center'>
            {/* Tombol Bayar untuk order yang belum lunas */}
            {row.original.status !== 'lunas' && row.original.remainingAmount > 0 && (
              <IconButton 
                onClick={() => handlePaymentClick(row.original)}
                title="Input Pembayaran"
                color="success"
              >
                <i className='tabler-cash text-success' />
              </IconButton>
            )}
            
            <IconButton onClick={() => router.push(`/apps/casandra/transaksi/pesanan/view/${row.original.id}`)}>
              <i className='tabler-eye text-primary' />
            </IconButton>
            <IconButton onClick={() => router.push(`/apps/casandra/transaksi/pesanan/edit/${row.original.id}`)}>
              <i className='tabler-edit text-textSecondary' />
            </IconButton>
            
            {/* Tombol Print dengan dropdown */}
            <IconButton 
              onClick={(e) => handlePrintClick(e, row.original)}
              title="Print"
            >
              <i className='tabler-printer text-info' />
            </IconButton>
            
            {row.original.status !== 'batal' && (
              <IconButton 
                onClick={() => handleStatusUpdate(row.original.id, 'batal')}
                title="Batalkan Pesanan"
              >
                <i className='tabler-x text-error' />
              </IconButton>
            )}
          </div>
        )
      }
    ], [data, router, paymentTypes])

  const table = useReactTable({
    data,
    columns,
    state: { 
      sorting,
      pagination: paginationState
    },
    onSortingChange: setSorting,
    onPaginationChange: setPaginationState,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.ceil(totalCount / paginationState.pageSize),
    autoResetPageIndex: false
  })

  return (
    <>
      <Card>
        <CardHeader title='Daftar Pesanan' />
        
        {/* Filter Section */}
        <Box sx={{ p: 3, display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
          <CustomTextField
            select
            label='Filter Status'
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className='min-w-[150px]'
          >
            {statusOptions.map(option => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </CustomTextField>

          {/* Quick Status Filter Chips */}
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            {statusOptions.filter(opt => opt.value !== '').map(option => (
              <Chip
                key={option.value}
                label={option.label}
                clickable
                color={statusFilter === option.value ? 'primary' : 'default'}
                variant={statusFilter === option.value ? 'filled' : 'outlined'}
                onClick={() => setStatusFilter(
                  statusFilter === option.value ? '' : option.value
                )}
              />
            ))}
          </Box>
        </Box>
        <Divider />

        {/* Action Buttons */}
        <Box sx={{ p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
            <CustomTextField
              select
              value={paginationState.pageSize}
              onChange={e => setPaginationState(prev => ({ 
                ...prev, 
                pageSize: Number(e.target.value),
                pageIndex: 0
              }))}
              className='w-[120px]'
            >
              <MenuItem value='10'>10</MenuItem>
              <MenuItem value='25'>25</MenuItem>
              <MenuItem value='50'>50</MenuItem>
            </CustomTextField>
            
            <Button
              color='secondary'
              variant='tonal'
              startIcon={<i className='tabler-upload' />}
            >
              Export
            </Button>
          </Box>

          <Button
            variant='contained'
            startIcon={<i className='tabler-plus' />}
            onClick={() => setAddDrawerOpen(true)}
          >
            Tambah Pesanan
          </Button>
        </Box>
        <Divider />

        {/* Table */}
        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
              {table.getHeaderGroups().map(headerGroup => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map(header => (
                    <th key={header.id}>
                      <div
                        className='flex items-center cursor-pointer'
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {{
                          asc: ' 🔼',
                          desc: ' 🔽',
                        }[header.column.getIsSorted() as string] ?? null}
                      </div>
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={columns.length} className='text-center py-8'>
                    <CircularProgress />
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className='text-center py-8'>
                    Tidak ada data yang ditemukan
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map(row => (
                  <tr key={row.id}>
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          component={() => (
            <TablePaginationComponent
              table={table}
              totalCount={totalCount}
              pageSize={paginationState.pageSize}
              currentPage={paginationState.pageIndex + 1}
              onPageChange={page => setPaginationState(prev => ({ ...prev, pageIndex: page - 1 }))}
              onPageSizeChange={newSize => setPaginationState({ pageIndex: 0, pageSize: newSize })}
              isLoading={isLoading}
            />
          )}
          count={totalCount}
          rowsPerPage={paginationState.pageSize}
          page={paginationState.pageIndex}
          onPageChange={(_, page) => setPaginationState(prev => ({ ...prev, pageIndex: page }))}
        />
      </Card>

      {/* Add Order Drawer */}
      <AddOrderDrawer
        open={addDrawerOpen}
        onClose={() => setAddDrawerOpen(false)}
        onSuccess={() => {
          setAddDrawerOpen(false)
          fetchData()
        }}
      />

      {/* Payment Dialog */}
      <Dialog open={paymentDialogOpen} onClose={() => setPaymentDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Input Pembayaran</DialogTitle>
        <DialogContent>
          {selectedOrder && (
            <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 3 }}>
              <Typography variant="h6">No. Pesanan: {selectedOrder.code}</Typography>
              <Typography>Customer: {selectedOrder.customer.name}</Typography>
              <Typography>Total Harga: Rp {selectedOrder.totalAmount.toLocaleString('id-ID')}</Typography>
              <Typography>DP Sebelumnya: Rp {selectedOrder.dpAmount.toLocaleString('id-ID')}</Typography>
              <Typography variant="h6" color="error">
                Sisa Pembayaran: Rp {selectedOrder.remainingAmount.toLocaleString('id-ID')}
              </Typography>

              <Divider />

              {/* Form Pembayaran */}
              <FormControl fullWidth>
                <InputLabel>Jenis Pembayaran</InputLabel>
                <Select
                  value={paymentTypeId}
                  label="Jenis Pembayaran"
                  onChange={(e) => setPaymentTypeId(e.target.value)}
                  required
                >
                  <MenuItem value="">Pilih Jenis Pembayaran</MenuItem>
                  {paymentTypes.map((type) => (
                    <MenuItem key={type.id} value={type.id}>
                      {type.name}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>

              {selectedPaymentType?.isTransfer && (
                <FormControl fullWidth>
                  <InputLabel>Bank</InputLabel>
                  <Select
                    value={bankId}
                    label="Bank"
                    onChange={(e) => setBankId(e.target.value)}
                    required
                  >
                    <MenuItem value="">Pilih Bank</MenuItem>
                    {banks.map((bank) => (
                      <MenuItem key={bank.id} value={bank.id}>
                        {bank.name} - {bank.accountNo} ({bank.accountName})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}

              <TextField
                fullWidth
                type="number"
                label="Jumlah Pembayaran"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(parseFloat(e.target.value) || 0)}
                inputProps={{ 
                  min: 0,
                  max: selectedOrder.remainingAmount
                }}
                required
              />

              <TextField
                fullWidth
                type="date"
                label="Tanggal Pembayaran"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                required
              />

              {paymentAmount > selectedOrder.remainingAmount && (
                <Typography color="error" variant="body2">
                  ⚠️ Jumlah pembayaran melebihi sisa pembayaran
                </Typography>
              )}

              {paymentAmount > 0 && paymentAmount <= selectedOrder.remainingAmount && (
                <Box sx={{ p: 2, bgcolor: 'success.light', borderRadius: 1 }}>
                  <Typography variant="body2" color="success.dark">
                    <strong>Informasi Pembayaran:</strong><br />
                    Jumlah Bayar: Rp {paymentAmount.toLocaleString('id-ID')}<br />
                    Sisa setelah bayar: Rp {(selectedOrder.remainingAmount - paymentAmount).toLocaleString('id-ID')}
                  </Typography>
                </Box>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button 
            onClick={() => setPaymentDialogOpen(false)}
            disabled={isProcessingPayment}
          >
            Batal
          </Button>
          <Button 
            onClick={processPayment}
            variant="contained"
            color="success"
            disabled={
              isProcessingPayment || 
              paymentAmount <= 0 || 
              paymentAmount > selectedOrder?.remainingAmount ||
              !paymentTypeId ||
              (selectedPaymentType?.isTransfer && !bankId)
            }
          >
            {isProcessingPayment ? <CircularProgress size={20} /> : 'Proses Pembayaran'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Print Menu */}
      <Menu
        anchorEl={printMenuAnchor}
        open={Boolean(printMenuAnchor)}
        onClose={handlePrintMenuClose}
      >
        <MenuItem onClick={() => handlePrint('order')}>
          <i className='tabler-printer text-info mr-2' />
          Print Nota Order
        </MenuItem>
        {selectedOrderForPrint?.status === 'lunas' && (
          <MenuItem onClick={() => handlePrint('pelunasan')}>
            <i className='tabler-receipt text-success mr-2' />
            Print Bukti Pelunasan
          </MenuItem>
        )}
      </Menu>
    </>
  )
}

export default OrderListTable
