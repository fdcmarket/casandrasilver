'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import {
  Card, CardHeader, Button, Divider, IconButton, MenuItem,
  Typography, CircularProgress, Dialog, DialogTitle, DialogContent,
  DialogContentText, DialogActions
} from '@mui/material'
import Box from '@mui/material/Box'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import dayjs from 'dayjs'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import tableStyles from '@core/styles/table.module.css'
import AddServiceTransactionDrawer from './AddServiceTransactionDrawer'

type ServiceTransaction = {
  id: string
  code: string
  date: string
  customer_name: string
  service_type: string
  item_name?: string
  amount: number
  description?: string
  created_by?: { id: string; name: string }
}

const columnHelper = createColumnHelper<ServiceTransaction>()

export default function ServiceTransactionListTable() {
  const [data, setData] = useState<ServiceTransaction[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [totalCount, setTotalCount] = useState(0)
  const [paginationState, setPaginationState] = useState({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])
  const [globalFilter, setGlobalFilter] = useState('')
  const [filterServiceType, setFilterServiceType] = useState('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editData, setEditData] = useState<any | null>(null)

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<ServiceTransaction | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Advanced filter states
  const [filterField, setFilterField] = useState('code')
  const [filterOperator, setFilterOperator] = useState('contains')
  const [filterValue, setFilterValue] = useState('')

  const { lang: locale } = useParams()
  const router = useRouter()

  // Filter options
  const filterFields = [
    { value: 'code', label: 'Kode' },
    { value: 'customer_name', label: 'Nama Pelanggan' },
    { value: 'service_type', label: 'Jenis Servis' },
    { value: 'item_name', label: 'Nama Barang' },
    { value: 'description', label: 'Keterangan' },
    { value: 'created_by.name', label: 'Dibuat Oleh' }
  ]

  const filterOperators = [
    { value: 'contains', label: 'Mengandung Kata' },
    { value: 'startsWith', label: 'Diawali Dengan' },
    { value: 'equals', label: 'Sama Dengan' }
  ]

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: (paginationState.pageIndex + 1).toString(),
        limit: paginationState.pageSize.toString(),
        sortBy: (sorting[0]?.id as string) || 'created_at',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
        search: globalFilter,
        serviceType: filterServiceType,
        filterField,
        filterOperator,
        filterValue
      })
      const res = await fetch(`/api/apps/casandra/service-transaction?${params}`)
      const json = await res.json()
      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      } else {
        console.error(json.error)
      }
    } catch (err) {
      console.error(err)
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
    setFilterServiceType('')
    setPaginationState(prev => ({ ...prev, pageIndex: 0 }))
  }

  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting])

  const handleDeleteClick = (item: ServiceTransaction) => {
    setItemToDelete(item)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!itemToDelete) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/apps/casandra/service-transaction/${itemToDelete.id}`, { method: 'DELETE' })
      const json = await res.json()
      if (json.success) fetchData()
      else alert(json.error || 'Gagal menghapus')
    } catch (err) {
      console.error(err)
      alert('Gagal menghapus')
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
      cell: info => <Typography className='font-medium'>{info.getValue()}</Typography>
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
      cell: info => <Typography>{dayjs(info.getValue()).format('DD/MM/YYYY')}</Typography>
    }),
    columnHelper.accessor('customer_name', {
      header: () => (
        <div
          className='cursor-pointer select-none flex items-center gap-1'
          onClick={() =>
            setSorting([{ id: 'customer_name', desc: sorting[0]?.id === 'customer_name' ? !sorting[0].desc : false }])
          }
        >
          Pelanggan
          {sorting[0]?.id === 'customer_name' && (
            <i className={`tabler-chevron-${sorting[0].desc ? 'down' : 'up'}`} />
          )}
        </div>
      ),
      cell: info => <Typography>{info.getValue()}</Typography>
    }),
    columnHelper.accessor('service_type', {
      header: () => (
        <div
          className='cursor-pointer select-none flex items-center gap-1'
          onClick={() =>
            setSorting([{ id: 'service_type', desc: sorting[0]?.id === 'service_type' ? !sorting[0].desc : false }])
          }
        >
          Jenis Servis
          {sorting[0]?.id === 'service_type' && (
            <i className={`tabler-chevron-${sorting[0].desc ? 'down' : 'up'}`} />
          )}
        </div>
      ),
      cell: info => <Typography>{info.getValue()}</Typography>
    }),
    columnHelper.accessor('item_name', {
      header: 'Barang',
      cell: info => <Typography>{info.getValue() || '-'}</Typography>
    }),
    columnHelper.accessor('amount', {
      header: () => (
        <div
          className='cursor-pointer select-none flex items-center gap-1'
          onClick={() =>
            setSorting([{ id: 'amount', desc: sorting[0]?.id === 'amount' ? !sorting[0].desc : false }])
          }
        >
          Jumlah
          {sorting[0]?.id === 'amount' && (
            <i className={`tabler-chevron-${sorting[0].desc ? 'down' : 'up'}`} />
          )}
        </div>
      ),
      cell: info => <Typography>{`Rp ${Number(info.getValue()).toLocaleString('id-ID')}`}</Typography>
    }),
    columnHelper.accessor('description', {
      header: 'Keterangan',
      cell: info => <Typography>{info.getValue() || '-'}</Typography>
    }),
    {
      id: 'actions',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className='flex items-center'>
          <IconButton onClick={() => { setEditData(row.original); setDrawerOpen(true) }}>
            <i className='tabler-edit text-textSecondary' />
          </IconButton>
          <IconButton onClick={() => handleDeleteClick(row.original)}>
            <i className='tabler-trash text-error' />
          </IconButton>
          <IconButton onClick={() => window.open(`/api/apps/casandra/service-transaction/${row.original.id}/print`, '_blank')}>
            <i className='tabler-printer text-primary' />
          </IconButton>
          <IconButton onClick={() => router.push(`/apps/casandra/service-transaction/koreksi/${row.original.id}`)}>
            <i className='tabler-adjustments text-warning' />
          </IconButton>
        </div>
      )
    }
  ], [sorting])

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.ceil(totalCount / paginationState.pageSize),
    autoResetPageIndex: false
  })

  return (
    <Card>
      <CardHeader title="Transaksi Servis / Cuci" />
      
      {/* Filters Section */}
      <CardHeader title="Filters" />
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

        {/* Service Type Filter */}
        <div className='flex items-center gap-4'>
          <CustomTextField 
            select 
            value={filterServiceType} 
            onChange={e => setFilterServiceType(e.target.value)}
            style={{ minWidth: 160 }}
            label="Jenis Servis"
          >
            <MenuItem value=''>Semua</MenuItem>
            <MenuItem value='repair'>Perbaikan</MenuItem>
            <MenuItem value='cleaning'>Cuci</MenuItem>
          </CustomTextField>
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
          onClick={() => { setEditData(null); setDrawerOpen(true) }}
        >
          Tambah Transaksi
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

      <TablePaginationComponent
        table={table}
        totalCount={totalCount}
        pageSize={paginationState.pageSize}
        currentPage={paginationState.pageIndex + 1}
        onPageChange={page => setPaginationState(prev => ({ ...prev, pageIndex: page - 1 }))}
        onPageSizeChange={size => setPaginationState({ pageIndex: 0, pageSize: size })}
        isLoading={isLoading}
      />

      <AddServiceTransactionDrawer
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setEditData(null) }}
        editData={editData}
        onSaved={() => { fetchData(); setDrawerOpen(false); setEditData(null) }}
      />

      <Dialog open={deleteDialogOpen} onClose={cancelDelete}>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Apakah Anda yakin ingin menghapus transaksi dengan kode{" "}
            <Typography component="span" fontWeight="bold">{itemToDelete?.code}</Typography>?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={cancelDelete} disabled={isDeleting}>Batal</Button>
          <Button onClick={confirmDelete} color="error" variant="contained" disabled={isDeleting}>
            {isDeleting ? 'Menghapus...' : 'Hapus'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}
