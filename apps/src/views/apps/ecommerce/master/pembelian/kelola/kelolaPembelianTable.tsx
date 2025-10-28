'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import tableStyles from '@core/styles/table.module.css'

type PurchaseItemResponse = {
    id: string
    weight: number
    quantity: number
    price: number
    potongan: number
    status: string
    created_at: string
    purchase: {
      id: string
      code: string
      date: string
      user: {
        id: string
        name: string
        email: string
      }
      purchaseType: {
        id: string
        code: string
        name: string
      }
    }
}

const columnHelper = createColumnHelper<PurchaseItemResponse>()

const PurchaseItemsTable = () => {
  const [data, setData] = useState<PurchaseItemResponse[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [globalFilter, setGlobalFilter] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [paginationState, setPaginationState] = useState({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])
  const [statusFilter, setStatusFilter] = useState('')
  const [rowSelection, setRowSelection] = useState({})
  const [isUpdating, setIsUpdating] = useState(false)

  const [filterField, setFilterField] = useState('purchase.code')
  const [filterOperator, setFilterOperator] = useState('contains')
  const [filterValue, setFilterValue] = useState('')

  const { lang: locale } = useParams()
  const router = useRouter()

  // Filter options
  const filterFields = [
    { value: 'purchase.code', label: 'Kode Pembelian' },
    { value: 'purchase.date', label: 'Tanggal Pembelian' },
    { value: 'purchase.user.name', label: 'Operator' },
    { value: 'purchase.purchaseType.name', label: 'Jenis Pembelian' },
    { value: 'weight', label: 'Berat' },
    { value: 'quantity', label: 'Quantity' },
    { value: 'price', label: 'Harga' },
    { value: 'status', label: 'Status' }
  ]

  const filterOperators = [
    { value: 'contains', label: 'Mengandung Kata' },
    { value: 'startsWith', label: 'Diawali Dengan' },
    { value: 'equals', label: 'Sama Dengan' }
  ]

  const statusOptions = [
    { value: '', label: 'Semua Status' },
    { value: 'pengecekan', label: 'Pengecekan' },
    { value: 'barang_rusak', label: 'Barang Rusak' },
    { value: 'cucian', label: 'Cucian' }
  ]

  const handleBulkStatusUpdate = async (status: string) => {
    const selectedIds = Object.keys(rowSelection)
      .filter(id => rowSelection[id as keyof typeof rowSelection])
      .map(id => data[parseInt(id)].id)

    if (selectedIds.length === 0) {
      alert('Pilih minimal satu item untuk diupdate')
      return
    }

    if (!confirm(`Update status ${selectedIds.length} item menjadi ${getStatusLabel(status)}?`)) {
      return
    }

    setIsUpdating(true)
    try {
      const res = await fetch('/api/apps/casandra/purchase/bulk-update', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemIds: selectedIds,
          status: status
        })
      })

      const result = await res.json()

      if (result.success) {
        alert(`Status berhasil diupdate untuk ${result.data.updatedCount} item`)
        setRowSelection({}) // Reset selection
        fetchData() // Refresh data
      } else {
        alert('Gagal update status: ' + result.error)
      }
    } catch (error) {
      console.error('Error updating status:', error)
      alert('Terjadi kesalahan saat update status')
    } finally {
      setIsUpdating(false)
    }
  }


  // Fungsi fetch data
  const fetchData = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: (paginationState.pageIndex + 1).toString(),
        limit: paginationState.pageSize.toString(),
        sortBy: sorting[0]?.id || 'created_at',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
        search: globalFilter,
        filterField,
        filterOperator,
        filterValue,
        status: statusFilter
      })

      const res = await fetch(`/api/apps/casandra/purchase/item?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      alert('Gagal memuat data barang pembelian')
    } finally {
      setIsLoading(false)
    }
  }

  const handleFilterApply = () => {
    setPaginationState(prev => ({ ...prev, pageIndex: 0 }))
    fetchData()
  }

  const handleFilterReset = () => {
    setFilterField('purchase.code')
    setFilterOperator('contains')
    setFilterValue('')
    setGlobalFilter('')
    setStatusFilter('')
    setPaginationState(prev => ({ ...prev, pageIndex: 0 }))
    fetchData()
  }

  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting, statusFilter])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'stok': return 'success'
      case 'barang_rusak': return 'error'
      default: return 'default'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'stok': return 'Stok'
      case 'barang_rusak': return 'Barang Rusak'
      default: return status
    }
  }

  // Debug: Log row selection state
  console.log('Row Selection:', rowSelection)
  console.log('Selected count:', Object.keys(rowSelection).filter(key => rowSelection[key]).length)

  const columns = useMemo(() => [
    {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            onChange={table.getToggleAllPageRowsSelectedHandler()}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onChange={row.getToggleSelectedHandler()}
          />
        ),
        size: 50
      },
    columnHelper.accessor('purchase.date', {
      header: 'Tanggal Pembelian',
      cell: ({ row }) => (
        <Typography>
          {new Date(row.original.purchase.date).toLocaleDateString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('purchase.code', {
      header: 'Kode Pembelian',
      cell: ({ row }) => (
        <Typography className='font-medium'>
          {row.original.purchase.code}
        </Typography>
      )
    }),
    columnHelper.accessor('purchase.purchaseType.name', {
      header: 'Jenis Pembelian',
      cell: ({ row }) => (
        <Typography>
          {row.original.purchase.purchaseType?.name || '-'}
        </Typography>
      )
    }),
    columnHelper.accessor('purchase.user.name', {
      header: 'Operator',
      cell: ({ row }) => (
        <Typography>
          {row.original.purchase.user?.name || '-'}
        </Typography>
      )
    }),
    columnHelper.accessor('weight', {
      header: 'Berat (gram)',
      cell: ({ row }) => (
        <Typography>
          {row.original.weight.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('quantity', {
      header: 'Quantity',
      cell: ({ row }) => (
        <Typography>
          {row.original.quantity.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('price', {
      header: 'Harga',
      cell: ({ row }) => (
        <Typography>
          Rp {row.original.price.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ row }) => (
        <Box
          sx={{
            px: 2,
            py: 1,
            borderRadius: 1,
            display: 'inline-flex',
            backgroundColor: theme => {
              switch (row.original.status) {
                case 'cucian': return theme.palette.success.light
                case 'barang_rusak': return theme.palette.error.light
                case 'pengecekan': return theme.palette.warning.light
                default: return theme.palette.grey[300]
              }
            },
            color: theme => {
              switch (row.original.status) {
                case 'cucian': return theme.palette.success.dark
                case 'barang_rusak': return theme.palette.error.dark
                case 'pengecekan': return theme.palette.warning.dark
                default: return theme.palette.grey[800]
              }
            }
          }}
        >
          <Typography variant='caption' fontWeight='bold'>
            {getStatusLabel(row.original.status)}
          </Typography>
        </Box>
      )
    }),
    {
      id: 'actions',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className='flex items-center'>
          <IconButton onClick={() => router.push(`/apps/casandra/transaksi/pembelian/edit-item/${row.original.id}`)}>
            <i className='tabler-edit text-textSecondary' />
          </IconButton>
          <IconButton onClick={() => router.push(`/apps/casandra/transaksi/pembelian/view-item/${row.original.id}`)}>
            <i className='tabler-eye text-primary' />
          </IconButton>
        </div>
      )
    }
  ], [router]) // Removed data dependency to avoid unnecessary re-renders

  const table = useReactTable({
    data,
    columns,
    state: { 
      sorting,
      pagination: paginationState,
      rowSelection // Add this to ensure row selection state is tracked
    },
    onSortingChange: setSorting,
    onPaginationChange: setPaginationState,
    onRowSelectionChange: setRowSelection, // Add this handler
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.ceil(totalCount / paginationState.pageSize),
    autoResetPageIndex: false,
    enableRowSelection: true, // Explicitly enable row selection
    getRowId: (row, index) => index.toString() // Use index as row ID
  })

  // Count selected rows
  const selectedRowCount = Object.keys(rowSelection).filter(key => rowSelection[key]).length

  return (
    <Card>
      <CardHeader title='Pengelolaan Barang Pembelian' />
      
      {/* Bulk Actions Section - Show when items are selected */}
      {selectedRowCount > 0 && (
        <>
          <Box sx={{ p: 3, bgcolor: 'primary.light', color: 'primary.contrastText' }}>
            <Typography variant='h6' gutterBottom>
              {selectedRowCount} item terpilih
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Button
                variant='contained'
                color='success'
                onClick={() => handleBulkStatusUpdate('cucian')}
                disabled={isUpdating}
                startIcon={<i className='tabler-check' />}
              >
                Set sebagai Cucian
              </Button>
              <Button
                variant='contained'
                color='error'
                onClick={() => handleBulkStatusUpdate('barang_rusak')}
                disabled={isUpdating}
                startIcon={<i className='tabler-x' />}
              >
                Set sebagai Rusak
              </Button>
              <Button
                variant='outlined'
                color='inherit'
                onClick={() => setRowSelection({})}
                startIcon={<i className='tabler-x' />}
              >
                Batal
              </Button>
            </Box>
            {isUpdating && (
              <Box sx={{ mt: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                <CircularProgress size={20} color="inherit" />
                <Typography variant='body2'>Updating status...</Typography>
              </Box>
            )}
          </Box>
          <Divider />
        </>
      )}

      <CardHeader title='Filters' />
      <div className='flex flex-col gap-4 p-6'>
        {/* Status Filter */}
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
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
            <Typography variant='body2' color='textSecondary'>
              Quick Filter:
            </Typography>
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
                sx={{
                  backgroundColor: statusFilter === option.value ? undefined : 
                    option.value === 'cucian' ? 'success.light' :
                    option.value === 'barang_rusak' ? 'error.light' :
                    option.value === 'pengecekan' ? 'warning.light' : undefined,
                  color: statusFilter === option.value ? undefined :
                    option.value === 'cucian' ? 'success.dark' :
                    option.value === 'barang_rusak' ? 'error.dark' :
                    option.value === 'pengecekan' ? 'warning.dark' : undefined
                }}
              />
            ))}
          </Box>
        </Box>

        {/* Global Search */}
        <div className='flex items-center gap-4'>
          <CustomTextField
            fullWidth
            value={globalFilter}
            onChange={e => setGlobalFilter(e.target.value)}
            placeholder='Cari di semua kolom...'
            onKeyPress={e => e.key === 'Enter' && handleFilterApply()}
          />
          <Button variant='contained' onClick={handleFilterApply}>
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
      </div>
      <Divider />

      {/* Action Buttons */}
      <div className='flex flex-wrap items-center justify-between gap-4 p-6'>
        <div className='flex items-center gap-4'>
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
        </div>

        {/* Selection Info */}
        {selectedRowCount > 0 && (
          <Typography variant='body2' color='primary'>
            {selectedRowCount} dari {data.length} item dipilih
          </Typography>
        )}
      </div>
      <Divider />

      <div className='overflow-x-auto'>
        <table className={tableStyles.table}>
          <thead>
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th key={header.id} style={{ width: header.column.id === 'select' ? '50px' : 'auto' }}>
                    <div
                      className='flex items-center cursor-pointer'
                      onClick={header.column.id !== 'select' ? header.column.getToggleSortingHandler() : undefined}
                    >
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.id !== 'select' && {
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
                <tr key={row.id} className={row.getIsSelected() ? 'bg-actionSelected' : ''}>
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
  )
}

export default PurchaseItemsTable
