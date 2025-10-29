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
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import tableStyles from '@core/styles/table.module.css'

import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'

type PurchaseResponse = {
  id: string
  code: string
  date: string
  description?: string | null
  created_at: string
  user: { id: string; name: string; email: string } // Diubah dari createdBy ke user
  purchaseType: { id: string; code: string; name: string }
  totalItems: number
  totalWeight: number
  totalPrice: number
}

const columnHelper = createColumnHelper<PurchaseResponse>()

const PurchaseListTable = () => {
  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState<PurchaseResponse[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [globalFilter, setGlobalFilter] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [paginationState, setPaginationState] = useState({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<PurchaseResponse | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [filterField, setFilterField] = useState('code')
  const [filterOperator, setFilterOperator] = useState('contains')
  const [filterValue, setFilterValue] = useState('')

  const { lang: locale } = useParams()
  const router = useRouter()

  // Filter options
  const filterFields = [
    { value: 'code', label: 'Kode Pembelian' },
    { value: 'purchaseType.code', label: 'Kode Jenis Pembelian' },
    { value: 'purchaseType.name', label: 'Nama Jenis Pembelian' },
    { value: 'user.name', label: 'Operator' }, // Diubah dari createdBy.name ke user.name
    { value: 'date', label: 'Tanggal' }
  ]

  const filterOperators = [
    { value: 'contains', label: 'Mengandung Kata' },
    { value: 'startsWith', label: 'Diawali Dengan' },
    { value: 'equals', label: 'Sama Dengan' }
  ]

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
        filterValue
      })

      const res = await fetch(`/api/apps/casandra/purchase/list?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      alert('Gagal memuat data pembelian')
    } finally {
      setIsLoading(false)
    }
  }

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
    fetchData()
  }

  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting])

  // Fungsi hapus
  const handleDeleteClick = (item: PurchaseResponse) => {
    setItemToDelete(item)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!itemToDelete) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/apps/casandra/purchase/${itemToDelete.id}`, { method: 'DELETE' })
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
    columnHelper.accessor('date', {
      header: 'Tanggal',
      cell: ({ row }) => (
        <Typography>
          {new Date(row.original.date).toLocaleDateString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('code', {
      header: 'Kode Pembelian',
      cell: ({ row }) => (
        <Typography className='font-medium'>
          {row.original.code}
        </Typography>
      )
    }),
    columnHelper.accessor('purchaseType.name', {
      header: 'Jenis Pembelian',
      cell: ({ row }) => (
        <Typography>
          {row.original.purchaseType?.name || '-'}
        </Typography>
      )
    }),
    columnHelper.accessor('user.name', { // Diubah dari createdBy.name ke user.name
      header: 'Operator',
      cell: ({ row }) => (
        <Typography>
          {row.original.user?.name || '-'}
        </Typography>
      )
    }),
    columnHelper.accessor('totalItems', {
      header: 'Jumlah Barang',
      cell: ({ row }) => (
        <Typography>
          {row.original.totalItems.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('totalWeight', {
      header: 'Total Berat (gram)',
      cell: ({ row }) => (
        <Typography>
          {row.original.totalWeight.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('totalPrice', {
      header: 'Total Harga',
      cell: ({ row }) => (
        <Typography>
          Rp {row.original.totalPrice.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    {
      id: 'actions',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className='flex items-center'>
          <IconButton onClick={() => router.push(`/apps/casandra/transaksi/pembelian/edit/${row.original.id}`)}>
            <i className='tabler-edit text-textSecondary' />
          </IconButton>
          <IconButton onClick={() => handleDeleteClick(row.original)}>
            <i className='tabler-trash text-error' />
          </IconButton>
          <IconButton onClick={() => router.push(`/apps/casandra/transaksi/pembelian/view/${row.original.id}`)}>
            <i className='tabler-eye text-primary' />
          </IconButton>
          <IconButton onClick={() => router.push(`/apps/casandra/transaksi/pembelian/print/${row.original.id}`)}>
            <i className='tabler-printer text-info' />
          </IconButton>
        </div>
      )
    }
  ], [data, router])

  const table = useReactTable({
    data,
    columns,
    state: { 
      rowSelection, 
      sorting, // Tambahkan sorting state
      pagination: paginationState
    },
    onSortingChange: setSorting, // Tambahkan sorting handler
    onPaginationChange: setPaginationState,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true, // Enable manual sorting
    pageCount: Math.ceil(totalCount / paginationState.pageSize),
    autoResetPageIndex: false
  })

  return (
    <Card>
      <CardHeader title='Daftar Pembelian' />
      <CardHeader title='Filters' />
      <div className='flex flex-col gap-4 p-6'>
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

        <Button
          variant='contained'
          startIcon={<i className='tabler-plus' />}
          onClick={() => router.push(`/apps/casandra/transaksi/pembelian/add`)}
        >
          Tambah Pembelian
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
                    {/* Tambahkan sorting indicator dan click handler */}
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

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onClose={cancelDelete}>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Apakah Anda yakin ingin menghapus pembelian dengan kode{" "}
            <Typography component="span" fontWeight="bold">{itemToDelete?.code}</Typography>?
            Tindakan ini tidak dapat dibatalkan.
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

export default PurchaseListTable
