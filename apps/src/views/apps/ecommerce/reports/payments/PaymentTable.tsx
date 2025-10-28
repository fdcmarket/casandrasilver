// views/apps/ecommerce/reports/payments/index.tsx
'use client'

import { useEffect, useMemo, useState } from 'react'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import classnames from 'classnames'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import Chip from '@mui/material/Chip'
import tableStyles from '@core/styles/table.module.css'
import Grid from '@mui/material/Grid'

type PaymentDetail = {
  id: string
  transactionType: 'sale' | 'purchase' | 'order' | 'service'
  code: string
  date: string
  customerName?: string
  supplierName?: string
  paymentType: string
  bankName?: string
  amount: number
  paidAmount: number
  paymentDate: string
}

type PaymentSummary = {
  paymentType: string
  totalAmount: number
  transactionCount: number
  banks: {
    bankName: string
    totalAmount: number
    transactionCount: number
  }[]
}

const columnHelper = createColumnHelper<PaymentDetail>()

const PaymentReport = () => {
  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState<PaymentDetail[]>([])
  const [summaryData, setSummaryData] = useState<PaymentSummary[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [globalFilter, setGlobalFilter] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [paginationState, setPaginationState] = useState({
    pageIndex: 0,
    pageSize: 10
  })
  const [sorting, setSorting] = useState([{ id: 'date', desc: true }])
  const [filterField, setFilterField] = useState('code')
  const [filterOperator, setFilterOperator] = useState('contains')
  const [filterValue, setFilterValue] = useState('')
  const [dateRange, setDateRange] = useState({
    startDate: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0]
  })

  // Filter options
  const filterFields = [
    { value: 'code', label: 'Kode Transaksi' },
    { value: 'transactionType', label: 'Jenis Transaksi' },
    { value: 'customerName', label: 'Nama Customer' },
    { value: 'paymentType', label: 'Jenis Pembayaran' },
    { value: 'bankName', label: 'Nama Bank' }
  ]

  const filterOperators = [
    { value: 'contains', label: 'Mengandung Kata' },
    { value: 'startsWith', label: 'Diawali Dengan' },
    { value: 'equals', label: 'Sama Dengan' }
  ]

  const transactionTypeOptions = [
    { value: 'sale', label: 'Penjualan' },
    { value: 'purchase', label: 'Pembelian' },
    { value: 'order', label: 'Pesanan' },
    { value: 'service', label: 'Servis' }
  ]

  // Fungsi untuk handle perubahan page
  const handlePageChange = (page: number) => {
    setPaginationState(prev => ({
      ...prev,
      pageIndex: page - 1
    }))
  }
  
  // Handler untuk perubahan page size
  const handlePageSizeChange = (newPageSize: number) => {
    setPaginationState(prev => ({
      ...prev,
      pageSize: newPageSize,
      pageIndex: 0
    }))
  }

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: (paginationState.pageIndex + 1).toString(),
        limit: paginationState.pageSize.toString(),
        sortBy: sorting[0]?.id || 'date',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        search: globalFilter
      })

      if (filterValue) {
        params.append('filterField', filterField)
        params.append('filterOperator', filterOperator)
        params.append('filterValue', filterValue)
      }

      const res = await fetch(`/api/apps/casandra/reports/payments?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data.details)
        setSummaryData(json.data.summary)
        setTotalCount(json.data.details.length)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      alert('Gagal memuat data laporan pembayaran')
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch data when component mounts or when dependencies change
  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting, dateRange])

  const getTransactionTypeColor = (type: string) => {
    switch (type) {
      case 'sale': return 'success'
      case 'purchase': return 'warning'
      case 'order': return 'info'
      case 'service': return 'primary'
      default: return 'default'
    }
  }

  const getTransactionTypeLabel = (type: string) => {
    switch (type) {
      case 'sale': return 'Penjualan'
      case 'purchase': return 'Pembelian'
      case 'order': return 'Pesanan'
      case 'service': return 'Servis'
      default: return type
    }
  }

  const getPaymentStatus = (paidAmount: number, amount: number) => {
    if (paidAmount === 0) return { label: 'Belum Bayar', color: 'error' as const }
    if (paidAmount < amount) return { label: 'DP', color: 'warning' as const }
    return { label: 'Lunas', color: 'success' as const }
  }

  const columns = useMemo(() => [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          {...{
            checked: table.getIsAllRowsSelected(),
            indeterminate: table.getIsSomeRowsSelected(),
            onChange: table.getToggleAllRowsSelectedHandler()
          }}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          {...{
            checked: row.getIsSelected(),
            disabled: !row.getCanSelect(),
            indeterminate: row.getIsSomeSelected(),
            onChange: row.getToggleSelectedHandler()
          }}
        />
      ),
      enableSorting: false
    },
    columnHelper.accessor('date', {
      header: 'Tanggal',
      cell: ({ row }) => (
        <Typography variant="body2">
          {new Date(row.original.date).toLocaleDateString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('transactionType', {
      header: 'Jenis Transaksi',
      cell: ({ row }) => (
        <Chip 
          label={getTransactionTypeLabel(row.original.transactionType)} 
          color={getTransactionTypeColor(row.original.transactionType)}
          size="small"
        />
      )
    }),
    columnHelper.accessor('code', {
      header: 'Kode',
      cell: ({ row }) => (
        <Typography variant="body2" fontWeight={600}>
          {row.original.code}
        </Typography>
      )
    }),
    columnHelper.accessor('customerName', {
      header: 'Customer/Supplier',
      cell: ({ row }) => (
        <Typography variant="body2">
          {row.original.customerName || row.original.supplierName || '-'}
        </Typography>
      )
    }),
    columnHelper.accessor('paymentType', {
      header: 'Jenis Pembayaran',
      cell: ({ row }) => (
        <Chip 
          label={row.original.paymentType} 
          variant="outlined"
          size="small"
          color={row.original.paymentType.toLowerCase() === 'cash' ? 'success' : 'primary'}
        />
      )
    }),
    columnHelper.accessor('bankName', {
      header: 'Bank',
      cell: ({ row }) => (
        <Typography variant="body2">
          {row.original.bankName || '-'}
        </Typography>
      )
    }),
    columnHelper.accessor('amount', {
      header: 'Total',
      cell: ({ row }) => (
        <Typography variant="body2" fontWeight={600} align="right">
          Rp {row.original.amount.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('paidAmount', {
      header: 'Dibayar',
      cell: ({ row }) => {
        const paymentStatus = getPaymentStatus(row.original.paidAmount, row.original.amount)
        
        return (
          <Typography 
            variant="body2" 
            fontWeight={600}
            color={paymentStatus.color}
            align="right"
          >
            Rp {row.original.paidAmount.toLocaleString('id-ID')}
          </Typography>
        )
      }
    }),
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => {
        const paymentStatus = getPaymentStatus(row.original.paidAmount, row.original.amount)
        
        return (
          <Chip 
            label={paymentStatus.label} 
            color={paymentStatus.color}
            size="small"
            variant="filled"
          />
        )
      }
    },
    columnHelper.accessor('paymentDate', {
      header: 'Tanggal Bayar',
      cell: ({ row }) => (
        <Typography variant="body2">
          {row.original.paymentDate ? new Date(row.original.paymentDate).toLocaleDateString('id-ID') : '-'}
        </Typography>
      )
    })
  ], [data])

  const table = useReactTable({
    data,
    columns,
    state: {
      rowSelection,
      sorting,
      pagination: paginationState
    },
    onSortingChange: setSorting,
    onPaginationChange: setPaginationState,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.ceil(totalCount / paginationState.pageSize),
    autoResetPageIndex: false
  })

  const handleFilterApply = () => {
    setPaginationState(prev => ({ ...prev, pageIndex: 0 }))
    fetchData()
  }

  const handleFilterReset = () => {
    setFilterField('code')
    setFilterOperator('contains')
    setFilterValue('')
    setGlobalFilter('')
    setPaginationState(prev => ({ ...prev, pageIndex: 0 }))
  }

  const handleDateChange = (field: string, value: string) => {
    setDateRange(prev => ({ ...prev, [field]: value }))
  }

  const handleExport = async () => {
    try {
      const params = new URLSearchParams({
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        export: 'true'
      })

      const res = await fetch(`/api/apps/casandra/reports/payments?${params}`)
      const blob = await res.blob()
      
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `laporan-pembayaran-${dateRange.startDate}-to-${dateRange.endDate}.xlsx`
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (error) {
      console.error('Error exporting data:', error)
      alert('Gagal mengekspor data')
    }
  }

  // Calculate totals for summary
  const totalAmount = summaryData.reduce((sum, item) => sum + item.totalAmount, 0)
  const totalTransactions = summaryData.reduce((sum, item) => sum + item.transactionCount, 0)

  return (
    <Box sx={{ p: 6 }}>
      <Typography variant='h4' className='flex gap-2 items-center' sx={{ mb: 4 }}>
        <i className='tabler-credit-card' />
        Laporan Jenis Pembayaran
      </Typography>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, var(--mui-palette-primary-main), var(--mui-palette-primary-dark))' }}>
            <Box sx={{ p: 3, color: 'white' }}>
              <Typography variant='h6' sx={{ mb: 1, opacity: 0.8, fontSize: '0.875rem' }}>
                Total Transaksi
              </Typography>
              <Typography variant='h4' sx={{ mb: 0.5 }}>
                {totalTransactions}
              </Typography>
              <Typography variant='body2' sx={{ opacity: 0.8, fontSize: '0.75rem' }}>
                seluruh jenis pembayaran
              </Typography>
            </Box>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, var(--mui-palette-success-main), var(--mui-palette-success-dark))' }}>
            <Box sx={{ p: 3, color: 'white' }}>
              <Typography variant='h6' sx={{ mb: 1, opacity: 0.8, fontSize: '0.875rem' }}>
                Total Nilai
              </Typography>
              <Typography variant='h4' sx={{ mb: 0.5 }}>
                Rp {totalAmount.toLocaleString('id-ID')}
              </Typography>
              <Typography variant='body2' sx={{ opacity: 0.8, fontSize: '0.75rem' }}>
                seluruh transaksi
              </Typography>
            </Box>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, var(--mui-palette-info-main), var(--mui-palette-info-dark))' }}>
            <Box sx={{ p: 3, color: 'white' }}>
              <Typography variant='h6' sx={{ mb: 1, opacity: 0.8, fontSize: '0.875rem' }}>
                Jenis Pembayaran
              </Typography>
              <Typography variant='h4' sx={{ mb: 0.5 }}>
                {summaryData.length}
              </Typography>
              <Typography variant='body2' sx={{ opacity: 0.8, fontSize: '0.75rem' }}>
                tersedia dalam sistem
              </Typography>
            </Box>
          </Card>
        </Grid>
        <Grid item xs={12} md={3}>
          <Card sx={{ background: 'linear-gradient(135deg, var(--mui-palette-warning-main), var(--mui-palette-warning-dark))' }}>
            <Box sx={{ p: 3, color: 'white' }}>
              <Typography variant='h6' sx={{ mb: 1, opacity: 0.8, fontSize: '0.875rem' }}>
                Periode
              </Typography>
              <Typography variant='h6' sx={{ mb: 0.5, fontSize: '1rem' }}>
                {new Date(dateRange.startDate).toLocaleDateString('id-ID')} - {new Date(dateRange.endDate).toLocaleDateString('id-ID')}
              </Typography>
              <Typography variant='body2' sx={{ opacity: 0.8, fontSize: '0.75rem' }}>
                tanggal laporan
              </Typography>
            </Box>
          </Card>
        </Grid>
      </Grid>

      <Card>
        <CardHeader title='Filter Laporan' />
        <Box className='flex flex-col gap-4 p-6'>
          {/* Date Range Filter */}
          <div className='flex flex-col gap-4 md:flex-row md:items-end'>
            <div className='flex flex-1 flex-col gap-4 md:flex-row'>
              <CustomTextField
                label='Tanggal Mulai'
                type='date'
                value={dateRange.startDate}
                onChange={e => handleDateChange('startDate', e.target.value)}
                InputLabelProps={{ shrink: true }}
                className='min-w-[200px]'
              />
              <CustomTextField
                label='Tanggal Akhir'
                type='date'
                value={dateRange.endDate}
                onChange={e => handleDateChange('endDate', e.target.value)}
                InputLabelProps={{ shrink: true }}
                className='min-w-[200px]'
              />
            </div>
            <div className='flex gap-2'>
              <Button variant='contained' onClick={fetchData}>
                Terapkan Periode
              </Button>
            </div>
          </div>

          {/* Global Search */}
          <div className='flex items-center gap-4'>
            <CustomTextField
              fullWidth
              value={globalFilter}
              onChange={e => setGlobalFilter(e.target.value)}
              placeholder='Cari di semua kolom...'
              onKeyPress={e => e.key === 'Enter' && fetchData()}
            />
            <Button variant='contained' onClick={fetchData}>
              Cari
            </Button>
          </div>

          {/* Advanced Filters */}
          <div className='flex flex-col gap-4 md:flex-row md:items-end'>
            <div className='flex flex-1 flex-col gap-4 md:flex-row'>
              <CustomTextField
                select
                label='Filter Berdasarkan'
                value={filterField}
                onChange={e => setFilterField(e.target.value)}
                className='min-w-[150px]'
              >
                {filterFields.map(field => (
                  <MenuItem key={field.value} value={field.value}>
                    {field.label}
                  </MenuItem>
                ))}
              </CustomTextField>

              <CustomTextField
                select
                label='Operator'
                value={filterOperator}
                onChange={e => setFilterOperator(e.target.value)}
                className='min-w-[150px]'
              >
                {filterOperators.map(operator => (
                  <MenuItem key={operator.value} value={operator.value}>
                    {operator.label}
                  </MenuItem>
                ))}
              </CustomTextField>

              <CustomTextField
                fullWidth
                label='Nilai Filter'
                value={filterValue}
                onChange={e => setFilterValue(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && handleFilterApply()}
                placeholder='Masukkan nilai filter...'
              />
            </div>

            <div className='flex gap-2'>
              <Button variant='contained' onClick={handleFilterApply}>
                Terapkan Filter
              </Button>
              <Button variant='tonal' onClick={handleFilterReset}>
                Reset
              </Button>
            </div>
          </div>
        </Box>
        <Divider />

        {/* Action Buttons */}
        <div className='flex flex-wrap items-center justify-between gap-4 p-6'>
          <div className='flex items-center gap-4'>
            <CustomTextField
              select
              value={paginationState.pageSize}
              onChange={e => handlePageSizeChange(Number(e.target.value))}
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
              onClick={handleExport}
            >
              Export
            </Button>
          </div>

          <Typography variant='body2' color='text.secondary'>
            Total: {totalCount} transaksi
          </Typography>
        </div>

        {/* Table */}
        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
              {table.getHeaderGroups().map(headerGroup => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map(header => (
                    <th key={header.id}>
                      {header.isPlaceholder ? null : (
                        <div
                          className={classnames({
                            'flex items-center cursor-pointer select-none': header.column.getCanSort(),
                          })}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {{
                            asc: <i className='tabler-chevron-up text-xl ml-1' />,
                            desc: <i className='tabler-chevron-down text-xl ml-1' />,
                          }[header.column.getIsSorted() as string] ?? null}
                        </div>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={columns.length} className='text-center py-8'>
                    <Box display="flex" justifyContent="center" alignItems="center">
                      <CircularProgress />
                    </Box>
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
                  <tr key={row.id} className={classnames({ selected: row.getIsSelected() })}>
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <TablePagination
          component={() => (
            <TablePaginationComponent 
              table={table}
              totalCount={totalCount}
              pageSize={paginationState.pageSize}
              currentPage={paginationState.pageIndex + 1}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              isLoading={isLoading}
            />
          )}
          count={totalCount}
          rowsPerPage={paginationState.pageSize}
          page={paginationState.pageIndex}
          onPageChange={(_, page) => setPaginationState(prev => ({ ...prev, pageIndex: page }))}
        />
      </Card>

      {/* Summary by Payment Type */}
      {summaryData.length > 0 && (
        <Card sx={{ mt: 4 }}>
          <CardHeader title='Ringkasan per Jenis Pembayaran' />
          <Box sx={{ p: 5 }}>
            <Grid container spacing={4}>
              {summaryData.map((summary, index) => (
                <Grid item xs={12} md={6} lg={4} key={index}>
                  <Card variant='outlined' sx={{ p: 4, height: '100%' }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                      <Typography variant='h6' component='div'>
                        {summary.paymentType}
                      </Typography>
                      <Box
                        sx={{
                          px: 3,
                          py: 1,
                          borderRadius: '12px',
                          backgroundColor: 
                            summary.paymentType.toLowerCase() === 'cash' 
                              ? 'var(--mui-palette-success-light)' 
                              : 'var(--mui-palette-primary-light)',
                          color: 
                            summary.paymentType.toLowerCase() === 'cash' 
                              ? 'var(--mui-palette-success-dark)' 
                              : 'var(--mui-palette-primary-dark)',
                          fontSize: '12px',
                          fontWeight: 600
                        }}
                      >
                        {summary.paymentType}
                      </Box>
                    </Box>

                    <Box sx={{ mb: 3 }}>
                      <Typography variant='h4' sx={{ color: 'primary.main', mb: 1 }}>
                        Rp {summary.totalAmount.toLocaleString('id-ID')}
                      </Typography>
                      <Typography variant='body2' color='text.secondary'>
                        {summary.transactionCount} transaksi
                      </Typography>
                    </Box>

                    {summary.banks.length > 0 && (
                      <Box>
                        <Typography variant='subtitle2' sx={{ mb: 2, fontWeight: 600 }}>
                          Detail Bank:
                        </Typography>
                        {summary.banks.map((bank, bankIndex) => (
                          <Box 
                            key={bankIndex} 
                            sx={{ 
                              display: 'flex', 
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              py: 2,
                              borderBottom: bankIndex < summary.banks.length - 1 ? '1px solid' : 'none',
                              borderColor: 'divider'
                            }}
                          >
                            <Box>
                              <Typography variant='body2' fontWeight={600}>
                                {bank.bankName}
                              </Typography>
                              <Typography variant='caption' color='text.secondary'>
                                {bank.transactionCount} transaksi
                              </Typography>
                            </Box>
                            <Typography variant='body2' fontWeight={600}>
                              Rp {bank.totalAmount.toLocaleString('id-ID')}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                    )}
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        </Card>
      )}
    </Box>
  )
}

export default PaymentReport
