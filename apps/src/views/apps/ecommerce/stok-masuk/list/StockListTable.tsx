'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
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
import tableStyles from '@core/styles/table.module.css'

import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'

type StockInboundResponse = {
  id: string
  code: string
  date: string
  description?: string | null
  created_at: string
  createdBy: { id: string; name: string }
  supplier?: { id: string; name: string } | null
  itemInputType: { id: string; code: string; name: string }
}

const columnHelper = createColumnHelper<StockInboundResponse>()

const StockListTable = () => {
  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState<StockInboundResponse[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [globalFilter, setGlobalFilter] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [paginationState, setPaginationState] = useState({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<StockInboundResponse | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [filterField, setFilterField] = useState('code')
  const [filterOperator, setFilterOperator] = useState('contains')
  const [filterValue, setFilterValue] = useState('')

  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10
  })
    // Filter options
    const filterFields = [
      { value: 'code', label: 'Kode' },
      { value: 'item_type.code', label: 'Kode Jenis' },
      { value: 'item_type.name', label: 'Nama Jenis' },
      { value: 'kadar.code', label: 'Kode Kadar' },
      { value: 'berat', label: 'Berat' },
      { value: 'created_by.name', label: 'Dibuat Oleh' }
    ]
  
    const filterOperators = [
      { value: 'contains', label: 'Mengandung Kata' },
      { value: 'startsWith', label: 'Diawali Dengan' },
      { value: 'equals', label: 'Sama Dengan' }
    ]

  const { lang: locale } = useParams()
  const router = useRouter()

  // Fungsi fetch data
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

      const res = await fetch(`/api/apps/casandra/stock-inbound/list?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      alert('Gagal memuat data stock inbound')
    } finally {
      setIsLoading(false)
    }
  }

  const handleFilterApply = () => {
    setPagination(prev => ({ ...prev, pageIndex: 0 })) // Reset to first page when filtering
    fetchData()
  }

  const handleFilterReset = () => {
    setFilterField('code')
    setFilterOperator('contains')
    setFilterValue('')
    setPagination(prev => ({ ...prev, pageIndex: 0 }))
  }

  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting, globalFilter])

  // Fungsi hapus
  const handleDeleteClick = (item: StockInboundResponse) => {
    setItemToDelete(item)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!itemToDelete) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock-inbound/${itemToDelete.id}`, { method: 'DELETE' })
      const result = await res.json()
      if (result.success) {
        fetchData()
      } else {
        alert('Gagal menghapus data: ' + (result.error || 'Unknown error'))
      }
    } catch (err) {
      console.error(err)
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

  const columns = useMemo(() => [
    columnHelper.accessor('code', {
      header: () => (
        <div
          className='cursor-pointer select-none flex items-center gap-1'
          onClick={() =>
            setSorting([{ id: 'code', desc: sorting[0]?.id === 'code' ? !sorting[0].desc : false }])
          }
        >
          Kode
          {sorting[0]?.id === 'code' && (
            <i className={`tabler-chevron-${sorting[0].desc ? 'down' : 'up'}`} />
          )}
        </div>
      ),
      cell: ({ row }) => <Typography className='font-medium'>{row.original.code}</Typography>
    }),
    columnHelper.accessor('date', {
      header: () => (
        <div
          className='cursor-pointer select-none flex items-center gap-1'
          onClick={() =>
            setSorting([{ id: 'date', desc: sorting[0]?.id === 'date' ? !sorting[0].desc : false }])
          }
        >
          Tanggal
          {sorting[0]?.id === 'date' && (
            <i className={`tabler-chevron-${sorting[0].desc ? 'down' : 'up'}`} />
          )}
        </div>
      ),
      cell: ({ row }) => <Typography>{new Date(row.original.date).toLocaleDateString()}</Typography>
    }),
    columnHelper.accessor('itemInputType.name', {
      header: 'Tipe Input',
      cell: ({ row }) => <Typography>{row.original.itemInputType?.name}</Typography>
    }),
    columnHelper.accessor('supplier.name', {
      header: 'Supplier',
      cell: ({ row }) => <Typography>{row.original.supplier?.name || '-'}</Typography>
    }),
    columnHelper.accessor('description', {
      header: 'Keterangan',
      cell: ({ row }) => <Typography>{row.original.description || '-'}</Typography>
    }),
    columnHelper.accessor('createdBy.name', {
      header: 'Dibuat Oleh',
      cell: ({ row }) => <Typography>{row.original.createdBy?.name}</Typography>
    }),
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className='flex items-center'>
          <IconButton onClick={() => router.push(`/apps/casandra/stok/stok-masuk/${row.original.id}`)}>
            <i className='tabler-eye text-info' />
          </IconButton>
          <IconButton onClick={() => router.push(`/apps/casandra/stok/stok-masuk/print/${row.original.id}`)}>
            <i className='tabler-printer text-primary' />
          </IconButton>
          {/* <IconButton onClick={() => router.push(`/apps/casandra/stock-inbound/edit/${row.original.id}`)}>
            <i className='tabler-edit text-textSecondary' />
          </IconButton> */}
          <IconButton onClick={() => handleDeleteClick(row.original)}>
            <i className='tabler-trash text-error' />
          </IconButton>
          <IconButton onClick={() => router.push(`/apps/casandra/stock-inbound/koreksi/${row.original.id}`)}>
            <i className='tabler-adjustments text-warning' />
          </IconButton>
        </div>
      )
    }
    
  ], [data, sorting])
  

  const table = useReactTable({
    data,
    columns,
    state: { rowSelection, sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.ceil(totalCount / paginationState.pageSize),
    autoResetPageIndex: false
  })

  return (
    <Card>
      <CardHeader title='Barang Masuk' />
      <CardHeader title='Filters' />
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
          >
            Export
          </Button>
        </div>

        <Button
          variant='contained'
          startIcon={<i className='tabler-plus' />}
          onClick={() => router.push(`/apps/casandra/stok/stok-masuk/add-stock-inbound`)}
        >
          Barang Masuk
        </Button>
      </div>
      <Divider />

      <div className='overflow-x-auto'>
        <table className={tableStyles.table}>
          <thead>
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th key={header.id}>
                    {flexRender(header.column.columnDef.header, header.getContext())}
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

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onClose={cancelDelete}>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Apakah Anda yakin ingin menghapus inbound dengan kode{" "}
            <Typography component="span" fontWeight="bold">{itemToDelete?.code}</Typography>?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={cancelDelete} disabled={isDeleting}>Batal</Button>
          <Button onClick={confirmDelete} color='error' variant='contained' disabled={isDeleting}>
            {isDeleting ? 'Menghapus...' : 'Hapus'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default StockListTable
