'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Card,
  CardHeader,
  Button,
  MenuItem,
  Divider,
  IconButton,
  Typography,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions
} from '@mui/material'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import tableStyles from '@core/styles/table.module.css'

import AddIncomeDrawer from './AddIncomeDrawer' // drawer form add/edit income

type IncomeResponse = {
  id: string
  code: string
  date: string
  amount: number
  description?: string
  created_at: string
  created_by?: {
    id: string
    name: string
  }
}

const columnHelper = createColumnHelper<IncomeResponse>()

const IncomeListTable = () => {
  const router = useRouter()

  const [data, setData] = useState<IncomeResponse[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)

  const [paginationState, setPaginationState] = useState({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])
  const [globalFilter, setGlobalFilter] = useState('')

  const [filterField, setFilterField] = useState('code')
  const [filterOperator, setFilterOperator] = useState('contains')
  const [filterValue, setFilterValue] = useState('')

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editData, setEditData] = useState<IncomeResponse | null>(null)

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<IncomeResponse | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const filterFields = [
    { value: 'code', label: 'Kode' },
    { value: 'date', label: 'Tanggal' },
    { value: 'amount', label: 'Jumlah' },
    { value: 'description', label: 'Deskripsi' },
    { value: 'created_by.name', label: 'Dibuat Oleh' }
  ]

  const filterOperators = [
    { value: 'contains', label: 'Mengandung Kata' },
    { value: 'startsWith', label: 'Diawali Dengan' },
    { value: 'equals', label: 'Sama Dengan' }
  ]

  // Fetch data incomes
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

      const res = await fetch(`/api/apps/casandra/finance/incomes?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      } else {
        console.error(json.error)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [paginationState, sorting, globalFilter])

  const handleFilterApply = () => {
    setPaginationState({ pageIndex: 0, pageSize: paginationState.pageSize })
    fetchData()
  }

  const handleFilterReset = () => {
    setFilterField('code')
    setFilterOperator('contains')
    setFilterValue('')
    fetchData()
  }

  // Delete process
  const handleDeleteClick = (item: IncomeResponse) => {
    setItemToDelete(item)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!itemToDelete) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/apps/casandra/finance/incomes/${itemToDelete.id}`, {
        method: 'DELETE'
      })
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

  // Table columns
  const columns = useMemo(
    () => [
      columnHelper.accessor('code', {
        header: 'Kode',
        cell: ({ row }) => <Typography className='font-medium'>{row.original.code}</Typography>
      }),
      columnHelper.accessor('date', {
        header: 'Tanggal',
        cell: ({ row }) => new Date(row.original.date).toLocaleDateString('id-ID')
      }),
      columnHelper.accessor('amount', {
        header: 'Jumlah',
        cell: ({ row }) =>
          `Rp ${Number(row.original.amount).toLocaleString('id-ID', {
            minimumFractionDigits: 2
          })}`
      }),
      columnHelper.accessor('description', {
        header: 'Deskripsi',
        cell: ({ row }) => row.original.description || '-'
      }),
      columnHelper.accessor('created_by.name', {
        header: 'Dibuat Oleh',
        cell: ({ row }) => row.original.created_by?.name || '-'
      }),
      {
        id: 'actions',
        header: 'Aksi',
        cell: ({ row }) => (
          <div className='flex items-center gap-1'>
            <IconButton
              color='primary'
              onClick={() => {
                setEditData(row.original)
                setDrawerOpen(true)
              }}
            >
              <i className='tabler-edit text-primary' />
            </IconButton>
            <IconButton color='error' onClick={() => handleDeleteClick(row.original)}>
              <i className='tabler-trash text-error' />
            </IconButton>
          </div>
        )
      }
    ],
    []
  )

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.ceil(totalCount / paginationState.pageSize)
  })

  return (
    <Card>
      <CardHeader title='Daftar Pemasukan (Income)' />
      <Divider />

      {/* Filters */}
      <div className='flex flex-col gap-4 p-6'>
        <div className='flex items-center gap-4'>
          <CustomTextField
            fullWidth
            value={globalFilter}
            onChange={e => setGlobalFilter(e.target.value)}
            placeholder='Cari semua kolom...'
            onKeyPress={e => e.key === 'Enter' && fetchData()}
          />
          <Button variant='contained' onClick={fetchData}>
            Cari
          </Button>
        </div>

        <div className='flex flex-col md:flex-row gap-4 md:items-end'>
          <CustomTextField select label='Field' value={filterField} onChange={e => setFilterField(e.target.value)}>
            {filterFields.map(f => (
              <MenuItem key={f.value} value={f.value}>
                {f.label}
              </MenuItem>
            ))}
          </CustomTextField>

          <CustomTextField select label='Operator' value={filterOperator} onChange={e => setFilterOperator(e.target.value)}>
            {filterOperators.map(o => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </CustomTextField>

          <CustomTextField
            fullWidth
            label='Nilai Filter'
            value={filterValue}
            onChange={e => setFilterValue(e.target.value)}
            onKeyPress={e => e.key === 'Enter' && handleFilterApply()}
          />

          <Button variant='contained' onClick={handleFilterApply}>
            Terapkan
          </Button>
          <Button variant='tonal' onClick={handleFilterReset}>
            Reset
          </Button>
        </div>
      </div>

      {/* Action buttons */}
      <Divider />
      <div className='flex items-center justify-between p-6'>
        <div />
        <Button variant='contained' startIcon={<i className='tabler-plus' />} onClick={() => setDrawerOpen(true)}>
          Tambah Income
        </Button>
      </div>
      <Divider />

      {/* Table */}
      <div className='overflow-x-auto'>
        <table className={tableStyles.table}>
          <thead>
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th key={header.id}>{flexRender(header.column.columnDef.header, header.getContext())}</th>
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
                  Tidak ada data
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

      {/* Pagination */}
      <TablePaginationComponent
        table={table}
        totalCount={totalCount}
        pageSize={paginationState.pageSize}
        currentPage={paginationState.pageIndex + 1}
        onPageChange={page => setPaginationState(prev => ({ ...prev, pageIndex: page - 1 }))}
        onPageSizeChange={size => setPaginationState({ pageIndex: 0, pageSize: size })}
        isLoading={isLoading}
      />

      {/* Drawer Add/Edit */}
      <AddIncomeDrawer
        open={drawerOpen}
        onClose={() => {
          setDrawerOpen(false)
          setEditData(null)
        }}
        editData={editData}
        onSuccess={() => {
          fetchData()
          setDrawerOpen(false)
          setEditData(null)
        }}
      />

      {/* Delete dialog */}
      <Dialog open={deleteDialogOpen} onClose={cancelDelete}>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Apakah Anda yakin ingin menghapus income dengan kode{' '}
            <Typography component='span' fontWeight='bold'>
              {itemToDelete?.code}
            </Typography>
            ?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={cancelDelete} disabled={isDeleting}>
            Batal
          </Button>
          <Button onClick={confirmDelete} color='error' variant='contained' disabled={isDeleting}>
            {isDeleting ? 'Menghapus...' : 'Hapus'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default IncomeListTable
