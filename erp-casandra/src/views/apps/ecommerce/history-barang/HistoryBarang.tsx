'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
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
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Chip from '@mui/material/Chip'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import classnames from 'classnames'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import tableStyles from '@core/styles/table.module.css'

type ItemHistoryResponse = {
  tanggal: string
  berat_awal: number
  jumlah_awal: number
  cucian: number
  penjualan_berat: number
  penjualan_jumlah: number
  barang_baru_berat: number
  barang_baru_jumlah: number
  barang_keluar_berat: number
  barang_keluar_jumlah: number
  total_berat: number
  total_jumlah: number
  barang_hilang_berat: number
  barang_hilang_jumlah: number
}

type TransactionDetail = {
  type: 'cucian' | 'penjualan' | 'barang_baru' | 'barang_keluar' | 'barang_hilang'
  description: string
  quantity: number
  weight: number
  amount?: number
  code?: string
  customer?: string
  supplier?: string
  timestamp: string
}

type DetailModalData = {
  tanggal: string
  transactions: TransactionDetail[]
  summary: {
    totalCucian: number
    totalPenjualan: number
    totalBarangBaru: number
    totalBarangKeluar: number
    totalBarangHilang: number
  }
}

const columnHelper = createColumnHelper<ItemHistoryResponse>()

const ItemHistoryTable = () => {
  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState<ItemHistoryResponse[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [globalFilter, setGlobalFilter] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10
  })
  const [paginationState, setPaginationState] = useState({
    pageIndex: 0,
    pageSize: 10
  })
  const [sorting, setSorting] = useState([{ id: 'tanggal', desc: true }])
  const [filterField, setFilterField] = useState('tanggal')
  const [filterOperator, setFilterOperator] = useState('equals')
  const [filterValue, setFilterValue] = useState('')
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [detailModalData, setDetailModalData] = useState<DetailModalData | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [activeTab, setActiveTab] = useState(0)
  
  const { lang: locale } = useParams()

  // Filter options untuk histori barang
  const filterFields = [
    { value: 'tanggal', label: 'Tanggal' },
    { value: 'berat_awal', label: 'Berat Awal' },
    { value: 'jumlah_awal', label: 'Jumlah Awal' },
    { value: 'cucian', label: 'Cucian' },
    { value: 'penjualan_berat', label: 'Penjualan Berat' },
    { value: 'barang_baru_berat', label: 'Barang Baru Berat' },
    { value: 'barang_keluar_berat', label: 'Barang Keluar Berat' },
    { value: 'barang_hilang_berat', label: 'Barang Hilang Berat' }
  ]

  const filterOperators = [
    { value: 'equals', label: 'Sama Dengan' },
    { value: 'greaterThan', label: 'Lebih Besar' },
    { value: 'lessThan', label: 'Lebih Kecil' },
    { value: 'between', label: 'Antara' }
  ]

  // Fungsi untuk handle view details
  const handleViewDetails = async (item: ItemHistoryResponse) => {
    setDetailLoading(true)
    setDetailModalOpen(true)
    
    try {
      const response = await fetch(`/api/apps/casandra/item-history/details?date=${item.tanggal}`)
      const result = await response.json()
      
      if (result.success) {
        setDetailModalData(result.data)
      } else {
        console.error('Failed to fetch details:', result.error)
        // Fallback: show basic info if API fails
        setDetailModalData({
          tanggal: item.tanggal,
          transactions: [],
          summary: {
            totalCucian: item.cucian,
            totalPenjualan: item.penjualan_berat,
            totalBarangBaru: item.barang_baru_berat,
            totalBarangKeluar: item.barang_keluar_berat,
            totalBarangHilang: item.barang_hilang_berat
          }
        })
      }
    } catch (error) {
      console.error('Error fetching details:', error)
      // Fallback data
      setDetailModalData({
        tanggal: item.tanggal,
        transactions: [],
        summary: {
          totalCucian: item.cucian,
          totalPenjualan: item.penjualan_berat,
          totalBarangBaru: item.barang_baru_berat,
          totalBarangKeluar: item.barang_keluar_berat,
          totalBarangHilang: item.barang_hilang_berat
        }
      })
    } finally {
      setDetailLoading(false)
    }
  }

  const handleCloseDetailModal = () => {
    setDetailModalOpen(false)
    setDetailModalData(null)
    setActiveTab(0)
  }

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
        sortBy: sorting[0]?.id || 'tanggal',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
        search: globalFilter
      })

      // Tambahkan filter date range jika ada
      if (filterField === 'tanggal' && filterValue) {
        if (filterOperator === 'between' && filterValue.includes(',')) {
          const [startDate, endDate] = filterValue.split(',')
          params.append('startDate', startDate)
          params.append('endDate', endDate)
        } else {
          params.append('date', filterValue)
        }
      } else if (filterValue) {
        params.append('filterField', filterField)
        params.append('filterOperator', filterOperator)
        params.append('filterValue', filterValue)
      }

      const res = await fetch(`/api/apps/casandra/item-history?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching history data:', error)
      alert('Gagal memuat data histori barang')
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch data ketika dependencies berubah
  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting, globalFilter, filterField, filterOperator, filterValue])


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
    columnHelper.accessor('tanggal', {
      header: 'Tanggal',
      cell: ({ row }) => (
        <Typography className='font-medium' color='text.primary'>
          {new Date(row.original.tanggal).toLocaleDateString('id-ID', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}
        </Typography>
      )
    }),
    // ... (kolom-kolom lainnya tetap sama)
    columnHelper.accessor('berat_awal', {
      header: 'Berat Awal (gr)',
      cell: ({ row }) => (
        <Typography>
          {row.original.berat_awal?.toLocaleString('id-ID') || '0'}
        </Typography>
      )
    }),
    columnHelper.accessor('jumlah_awal', {
      header: 'Jumlah Awal',
      cell: ({ row }) => (
        <Typography>
          {row.original.jumlah_awal?.toLocaleString('id-ID') || '0'}
        </Typography>
      )
    }),
    columnHelper.accessor('cucian', {
      header: 'Cucian',
      cell: ({ row }) => (
        <Typography color='primary.main'>
          {row.original.cucian?.toLocaleString('id-ID') || '0'}
        </Typography>
      )
    }),
    columnHelper.accessor('penjualan_berat', {
      header: 'Penjualan (gr)',
      cell: ({ row }) => (
        <Typography color='error.main'>
          {row.original.penjualan_berat?.toLocaleString('id-ID') || '0'}
        </Typography>
      )
    }),
    columnHelper.accessor('barang_baru_berat', {
      header: 'Barang Baru (gr)',
      cell: ({ row }) => (
        <Typography color='success.main'>
          {row.original.barang_baru_berat?.toLocaleString('id-ID') || '0'}
        </Typography>
      )
    }),
    columnHelper.accessor('barang_keluar_berat', {
      header: 'Barang Keluar (gr)',
      cell: ({ row }) => (
        <Typography color='warning.main'>
          {row.original.barang_keluar_berat?.toLocaleString('id-ID') || '0'}
        </Typography>
      )
    }),
    columnHelper.accessor('total_berat', {
      header: 'Total Berat (gr)',
      cell: ({ row }) => (
        <Typography className='font-medium' color='text.primary'>
          {row.original.total_berat?.toLocaleString('id-ID') || '0'}
        </Typography>
      )
    }),
    columnHelper.accessor('barang_hilang_berat', {
      header: 'Barang Hilang (gr)',
      cell: ({ row }) => (
        <Typography color='error.main'>
          {row.original.barang_hilang_berat?.toLocaleString('id-ID') || '0'}
        </Typography>
      )
    }),
    {
      id: 'actions',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className='flex items-center'>
          <IconButton onClick={() => handleViewDetails(row.original)} title='Lihat Detail'>
            <i className='tabler-eye text-textSecondary' />
          </IconButton>
          <IconButton onClick={() => handleExportDay(row.original)} title='Export Harian'>
            <i className='tabler-download text-primary' />
          </IconButton>
        </div>
      ),
      enableSorting: false
    }
  ], [])

  const table = useReactTable({
    data,
    columns,
    state: {
      rowSelection,
      sorting,
      pagination
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.ceil(totalCount / pagination.pageSize),
    autoResetPageIndex: false
  })

  const handleFilterApply = () => {
    setPagination(prev => ({ ...prev, pageIndex: 0 }))
    fetchData()
  }

  const handleFilterReset = () => {
    setFilterField('tanggal')
    setFilterOperator('equals')
    setFilterValue('')
    setPagination(prev => ({ ...prev, pageIndex: 0 }))
  }


  const handleExportDay = (item: ItemHistoryResponse) => {
    // Export data for specific day
    console.log('Export data for:', item.tanggal)
    // Implement export logic here
  }

  const handleExportAll = () => {
    // Export all filtered data
    console.log('Export all history data')
    // Implement export all logic here
  }

  return (
    <Card>
      <CardHeader title='Histori Barang' />
      <div className='flex flex-col gap-4 p-6'>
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
              placeholder={
                filterField === 'tanggal' && filterOperator === 'between' 
                  ? 'Format: YYYY-MM-DD,YYYY-MM-DD' 
                  : 'Masukkan nilai filter...'
              }
              type={filterField === 'tanggal' ? 'text' : 'text'}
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
      </div>
      <Divider />

      {/* Action Buttons */}
      <div className='flex flex-wrap items-center justify-between gap-4 p-6'>
        <div className='flex items-center gap-4'>
          <CustomTextField
            select
            value={table.getState().pagination.pageSize}
            onChange={e => table.setPageSize(Number(e.target.value))}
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
            onClick={handleExportAll}
          >
            Export
          </Button>
        </div>

        <div className='flex items-center gap-2'>
          <Typography variant='body2' color='text.secondary'>
            Total Data: {totalCount}
          </Typography>
        </div>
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
                  Tidak ada data histori yang ditemukan
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map(row => (
                <tr key={row.id}>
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
      {/* Detail Modal */}
      <Dialog
        open={detailModalOpen}
        onClose={handleCloseDetailModal}
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            minHeight: '600px'
          }
        }}
      >
        <DialogTitle>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Typography variant="h6">
              Detail Transaksi - {detailModalData ? new Date(detailModalData.tanggal).toLocaleDateString('id-ID', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              }) : ''}
            </Typography>
            <IconButton onClick={handleCloseDetailModal}>
              <i className='tabler-x' />
            </IconButton>
          </Box>
        </DialogTitle>
        
        <DialogContent dividers>
          {detailLoading ? (
            <Box display="flex" justifyContent="center" alignItems="center" height="200px">
              <CircularProgress />
            </Box>
          ) : detailModalData ? (
            <Box>
              {/* Summary Cards */}
              <Box display="grid" gridTemplateColumns="repeat(auto-fit, minmax(200px, 1fr))" gap={2} mb={3}>
                <Card variant="outlined" sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" color="primary.main">
                    {detailModalData.summary.totalCucian?.toLocaleString('id-ID') || '0'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Cucian
                  </Typography>
                </Card>
                <Card variant="outlined" sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" color="error.main">
                    {detailModalData.summary.totalPenjualan?.toLocaleString('id-ID') || '0'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Total Penjualan (gr)
                  </Typography>
                </Card>
                <Card variant="outlined" sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" color="success.main">
                    {detailModalData.summary.totalBarangBaru?.toLocaleString('id-ID') || '0'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Barang Baru (gr)
                  </Typography>
                </Card>
                <Card variant="outlined" sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" color="warning.main">
                    {detailModalData.summary.totalBarangKeluar?.toLocaleString('id-ID') || '0'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Barang Keluar (gr)
                  </Typography>
                </Card>
                <Card variant="outlined" sx={{ p: 2, textAlign: 'center' }}>
                  <Typography variant="h6" color="error.main">
                    {detailModalData.summary.totalBarangHilang?.toLocaleString('id-ID') || '0'}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Barang Hilang (gr)
                  </Typography>
                </Card>
              </Box>

              {/* Transactions Tabs */}
              <Tabs value={activeTab} onChange={(e, newValue) => setActiveTab(newValue)}>
                <Tab label="Semua Transaksi" />
                <Tab label="Cucian" />
                <Tab label="Penjualan" />
                <Tab label="Barang Baru" />
                <Tab label="Barang Keluar" />
                <Tab label="Barang Hilang" />
              </Tabs>

              <Box mt={2}>
                {detailModalData.transactions.length === 0 ? (
                  <Typography color="text.secondary" textAlign="center" py={4}>
                    Tidak ada data transaksi untuk tanggal ini
                  </Typography>
                ) : (
                  <Box>
                    {detailModalData.transactions
                      .filter(transaction => 
                        activeTab === 0 || 
                        (activeTab === 1 && transaction.type === 'cucian') ||
                        (activeTab === 2 && transaction.type === 'penjualan') ||
                        (activeTab === 3 && transaction.type === 'barang_baru') ||
                        (activeTab === 4 && transaction.type === 'barang_keluar') ||
                        (activeTab === 5 && transaction.type === 'barang_hilang')
                      )
                      .map((transaction, index) => (
                        <Card key={index} variant="outlined" sx={{ mb: 1, p: 2 }}>
                          <Box display="flex" justifyContent="space-between" alignItems="center">
                            <Box>
                              <Typography variant="subtitle1" fontWeight="medium">
                                {transaction.description}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                {transaction.code && `Kode: ${transaction.code}`}
                                {transaction.customer && ` • Customer: ${transaction.customer}`}
                                {transaction.supplier && ` • Supplier: ${transaction.supplier}`}
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {new Date(transaction.timestamp).toLocaleTimeString('id-ID')}
                              </Typography>
                            </Box>
                            <Box textAlign="right">
                              <Chip 
                                label={transaction.type.replace('_', ' ').toUpperCase()}
                                size="small"
                                color={
                                  transaction.type === 'cucian' ? 'primary' :
                                  transaction.type === 'penjualan' ? 'error' :
                                  transaction.type === 'barang_baru' ? 'success' :
                                  transaction.type === 'barang_keluar' ? 'warning' : 'error'
                                }
                              />
                              <Typography variant="subtitle1" fontWeight="medium" mt={0.5}>
                                {transaction.weight > 0 && `${transaction.weight.toLocaleString('id-ID')} gr`}
                                {transaction.quantity > 0 && ` • ${transaction.quantity} pcs`}
                              </Typography>
                              {transaction.amount && (
                                <Typography variant="body2" color="text.secondary">
                                  Rp {transaction.amount.toLocaleString('id-ID')}
                                </Typography>
                              )}
                            </Box>
                          </Box>
                        </Card>
                      ))}
                  </Box>
                )}
              </Box>
            </Box>
          ) : (
            <Typography color="text.secondary" textAlign="center" py={4}>
              Tidak ada data yang tersedia
            </Typography>
          )}
        </DialogContent>
        
        <DialogActions>
          <Button onClick={handleCloseDetailModal}>
            Tutup
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default ItemHistoryTable
