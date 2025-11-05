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
import Chip from '@mui/material/Chip'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import classnames from 'classnames'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import AddReceivableDrawer from './AddReceivableDrawer'
import PaymentDrawer from './PaymentDrawer'
import PaymentHistoryModal from './PaymentHistoryModal'
import tableStyles from '@core/styles/table.module.css'

import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'

type ReceivableResponse = {
  id: string
  code: string
  name: string
  description: string
  amount: number
  dueDate: string
  status: string
  totalPaid: number
  remainingAmount: number
  created_at: string
  created_by: {
    id: string
    name: string
    email: string
  }
  payments: Array<{
    id: string
    amount_paid: number
    payment_date: string
    note: string
  }>
  MasterStatus?: {
    id: string
    code: string
    name: string
  }
}

const columnHelper = createColumnHelper<ReceivableResponse>()

const ReceivableListTable = () => {
  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState<ReceivableResponse[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [globalFilter, setGlobalFilter] = useState('')
  const [addReceivableOpen, setAddReceivableOpen] = useState(false)
  const [paymentDrawerOpen, setPaymentDrawerOpen] = useState(false)
  const [historyModalOpen, setHistoryModalOpen] = useState(false)
  const [selectedReceivable, setSelectedReceivable] = useState<ReceivableResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [paginationState, setPaginationState] = useState({
    pageIndex: 0,
    pageSize: 10
  })
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<ReceivableResponse | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)  
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])
  const [filterField, setFilterField] = useState('code')
  const [filterOperator, setFilterOperator] = useState('contains')
  const [filterValue, setFilterValue] = useState('')
  
  const { lang: locale } = useParams()

  // Filter options
  const filterFields = [
    { value: 'code', label: 'Kode' },
    { value: 'name', label: 'Nama' },
    { value: 'description', label: 'Keterangan' },
    { value: 'amount', label: 'Nominal' },
    { value: 'status', label: 'Status' },
    { value: 'created_by.name', label: 'Dibuat Oleh' }
  ]

  const filterOperators = [
    { value: 'contains', label: 'Mengandung Kata' },
    { value: 'startsWith', label: 'Diawali Dengan' },
    { value: 'equals', label: 'Sama Dengan' }
  ]

  const handlePageChange = (page: number) => {
    setPaginationState(prev => ({
      ...prev,
      pageIndex: page - 1
    }))
  }
  
  const handlePageSizeChange = (newPageSize: number) => {
    setPaginationState(prev => ({
      ...prev,
      pageSize: newPageSize,
      pageIndex: 0
    }))
  }

  const handlePayment = (item: ReceivableResponse) => {
    setSelectedReceivable(item)
    setPaymentDrawerOpen(true)
  }

  const handleViewHistory = (item: ReceivableResponse) => {
    setSelectedReceivable(item)
    setHistoryModalOpen(true)
  }

  const handleDeleteClick = (item: ReceivableResponse) => {
    setItemToDelete(item)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!itemToDelete) return
    
    setIsDeleting(true)
    try {
      const response = await fetch(`/api/apps/casandra/receivable/${itemToDelete.id}`, {
        method: 'DELETE'
      })
      
      const result = await response.json()
      
      if (result.success) {
        alert('Data piutang berhasil dihapus!')
        fetchData()
      } else {
        alert('Gagal menghapus data: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error deleting receivable:', error)
      alert('Gagal menghapus data')
    } finally {
      setIsDeleting(false)
      setDeleteDialogOpen(false)
      setItemToDelete(null)
    }
  }

  const cancelDelete = () => {
    setDeleteDialogOpen(false)
    setItemToDelete(null)
  }

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: (paginationState.pageIndex + 1).toString(),
        limit: paginationState.pageSize.toString(),
        sortBy: sorting[0]?.id || 'created_at',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
        search: globalFilter
      })

      if (filterValue) {
        params.append('filterField', filterField)
        params.append('filterOperator', filterOperator)
        params.append('filterValue', filterValue)
      }

      const res = await fetch(`/api/apps/casandra/receivable/list?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      alert('Gagal memuat data piutang')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting, globalFilter, filterField, filterOperator, filterValue])

  const getStatusChip = (status: string, remainingAmount: number) => {
    const statusConfig: { [key: string]: { color: 'success' | 'warning' | 'error' | 'info', label: string } } = {
      paid: { color: 'success', label: 'Lunas' },
      partial: { color: 'warning', label: 'Sebagian' },
      unpaid: { color: 'error', label: 'Belum Bayar' }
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
    columnHelper.accessor('code', {
      header: 'Kode',
      cell: ({ row }) => (
        <Typography className='font-medium' color='text.primary'>
          {row.original.code}
        </Typography>
      )
    }),
    columnHelper.accessor('created_at', {
      header: 'Tanggal',
      cell: ({ row }) => (
        <Typography>
          {new Date(row.original.created_at).toLocaleDateString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('name', {
      header: 'Nama',
      cell: ({ row }) => (
        <div className='flex flex-col'>
          <Typography className='font-medium' color='text.primary'>
            {row.original.name}
          </Typography>
          {row.original.description && (
            <Typography variant='caption' color='text.secondary'>
              {row.original.description}
            </Typography>
          )}
        </div>
      )
    }),
    columnHelper.accessor('amount', {
      header: 'Jumlah',
      cell: ({ row }) => (
        <Typography fontWeight="bold">
          {new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR'
          }).format(row.original.amount)}
        </Typography>
      )
    }),
    columnHelper.accessor('totalPaid', {
      header: 'Pembayaran',
      cell: ({ row }) => (
        <Typography color="success.main">
          {new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR'
          }).format(row.original.totalPaid)}
        </Typography>
      )
    }),
    columnHelper.accessor('remainingAmount', {
      header: 'Sisa',
      cell: ({ row }) => (
        <Typography 
          color={row.original.remainingAmount > 0 ? "error.main" : "success.main"}
          fontWeight="bold"
        >
          {new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR'
          }).format(row.original.remainingAmount)}
        </Typography>
      )
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ row }) => getStatusChip(row.original.status, row.original.remainingAmount)
    }),
    {
      id: 'actions',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className='flex items-center gap-1'>
          <IconButton 
            onClick={() => handlePayment(row.original)}
            disabled={row.original.remainingAmount <= 0}
            title="Input Pembayaran"
          >
            <i className='tabler-cash text-success' />
          </IconButton>
          <IconButton 
            onClick={() => handleViewHistory(row.original)}
            title="Lihat History Pembayaran"
          >
            <i className='tabler-history text-info' />
          </IconButton>
          <IconButton 
            onClick={() => handleDeleteClick(row.original)}
            title="Hapus"
          >
            <i className='tabler-trash text-error' />
          </IconButton>
        </div>
      ),
      enableSorting: false
    }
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
    setPaginationState(prev => ({ ...prev, pageIndex: 0 }))
  }

  return (
    <Card>
      <CardHeader title="Daftar Piutang" />
      <div className='flex flex-col gap-4 p-6'>
        {/* Global Search */}
        <div className='flex items-center gap-4'>
          <CustomTextField
            fullWidth
            value={globalFilter}
            onChange={e => setGlobalFilter(e.target.value)}
            placeholder='Cari kode, nama, atau keterangan...'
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
      </div>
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
          >
            Export
          </Button>
        </div>

        <Button
          variant='contained'
          startIcon={<i className='tabler-plus' />}
          onClick={() => setAddReceivableOpen(true)}
        >
          Tambah Piutang
        </Button>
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
                  Tidak ada data piutang yang ditemukan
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

      {/* Drawers and Modals */}
      <AddReceivableDrawer
        open={addReceivableOpen}
        handleClose={() => setAddReceivableOpen(false)}
        onSuccess={fetchData}
      />
      
      <PaymentDrawer
        open={paymentDrawerOpen}
        handleClose={() => setPaymentDrawerOpen(false)}
        receivable={selectedReceivable}
        onSuccess={() => {
          setPaymentDrawerOpen(false)
          setSelectedReceivable(null)
          fetchData()
        }}
      />
      
      <PaymentHistoryModal
        open={historyModalOpen}
        handleClose={() => setHistoryModalOpen(false)}
        receivable={selectedReceivable}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialogOpen}
        onClose={cancelDelete}
        aria-labelledby="delete-dialog-title"
        PaperProps={{
          sx: {
            minWidth: '400px',
            maxWidth: '500px'
          }
        }}
      >
        <DialogTitle id="delete-dialog-title" sx={{ pb: 2 }}>
          <Box display="flex" alignItems="center">
            <i className='tabler-alert-triangle text-error text-xl mr-2' />
            Konfirmasi Hapus Piutang
          </Box>
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Apakah Anda yakin ingin menghapus piutang dengan kode: 
            <Typography component="span" fontWeight="bold" color="primary" sx={{ ml: 1 }}>
              {itemToDelete?.code}
            </Typography>
            ?
            <br />
            <Typography component="span" color="error" fontWeight="bold" fontSize="14px">
              Tindakan ini tidak dapat dibatalkan.
            </Typography>
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button 
            onClick={cancelDelete} 
            disabled={isDeleting}
            variant='tonal'
            size='medium'
          >
            Batal
          </Button>
          <Button 
            onClick={confirmDelete} 
            disabled={isDeleting}
            color='error'
            variant='contained'
            size='medium'
            startIcon={isDeleting ? <CircularProgress size={16} /> : <i className='tabler-trash' />}
          >
            {isDeleting ? 'Menghapus...' : 'Hapus'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default ReceivableListTable