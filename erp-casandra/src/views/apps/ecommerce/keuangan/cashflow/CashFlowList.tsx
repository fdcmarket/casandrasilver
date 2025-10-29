'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import Box from '@mui/material/Box'

import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import tableStyles from '@core/styles/table.module.css'
import dayjs from 'dayjs'
import AddCashFlowDrawer from './AddCashFlowDrawer' // Fixed typo in import

type CashFlowResponse = {
  id: string
  code: string
  date: string
  type: 'income' | 'expense'
  amount: number
  description?: string
  created_by: { id: string; name: string }
}

const columnHelper = createColumnHelper<CashFlowResponse>()

const CashFlowListTable = () => {
  const router = useRouter()
  const [data, setData] = useState<CashFlowResponse[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [totalCount, setTotalCount] = useState(0)
  const [paginationState, setPaginationState] = useState({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])
  const [globalFilter, setGlobalFilter] = useState('')
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<CashFlowResponse | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editData, setEditData] = useState<any | null>(null)

  // Fetch data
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

      const res = await fetch(`/api/apps/casandra/finance/cash-flow?${params}`)
      const json = await res.json()
      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      } else {
        alert(json.message || 'Gagal memuat data cash flow')
      }
    } catch (error) {
      console.error('Error fetching cash flow:', error)
      alert('Gagal memuat data cash flow')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting, globalFilter])

  const handleDeleteClick = (item: CashFlowResponse) => {
    setItemToDelete(item)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!itemToDelete) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/apps/casandra/finance/cash-flow/${itemToDelete.id}`, { method: 'DELETE' })
      const result = await res.json()
      if (result.success) {
        fetchData()
        setDeleteDialogOpen(false)
        setItemToDelete(null)
      } else {
        alert(result.message || 'Gagal menghapus data')
      }
    } catch (err) {
      console.error(err)
      alert('Gagal menghapus data')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleSort = (columnId: string) => {
    setSorting(current => {
      const existingSort = current.find(sort => sort.id === columnId)
      if (existingSort) {
        return [{ id: columnId, desc: !existingSort.desc }]
      }
      return [{ id: columnId, desc: true }]
    })
  }

  const columns = useMemo(() => [
    columnHelper.accessor('code', {
      header: () => (
        <div 
          className='cursor-pointer flex items-center gap-1' 
          onClick={() => handleSort('code')}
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
          className='cursor-pointer flex items-center gap-1' 
          onClick={() => handleSort('date')}
        >
          Tanggal
          {sorting[0]?.id === 'date' && (
            <i className={`tabler-chevron-${sorting[0].desc ? 'down' : 'up'}`} />
          )}
        </div>
      ),
      cell: info => dayjs(info.getValue()).format('DD/MM/YYYY')
    }),
    columnHelper.accessor('type', {
      header: 'Tipe',
      cell: info => (
        <Typography 
          color={info.getValue() === 'income' ? 'success.main' : 'error.main'}
          className='font-medium'
        >
          {info.getValue() === 'income' ? 'Pemasukan' : 'Pengeluaran'}
        </Typography>
      )
    }),
    columnHelper.accessor('amount', {
      header: () => (
        <div 
          className='cursor-pointer flex items-center gap-1' 
          onClick={() => handleSort('amount')}
        >
          Jumlah
          {sorting[0]?.id === 'amount' && (
            <i className={`tabler-chevron-${sorting[0].desc ? 'down' : 'up'}`} />
          )}
        </div>
      ),
      cell: info => `Rp ${Number(info.getValue()).toLocaleString('id-ID')}`
    }),
    columnHelper.accessor('description', {
      header: 'Keterangan',
      cell: info => info.getValue() || '-'
    }),
    columnHelper.accessor('created_by.name', {
      header: 'Dibuat Oleh',
      cell: info => info.row.original.created_by?.name || '-'
    }),
    {
      id: 'actions',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className='flex items-center gap-1'>
          <IconButton 
            onClick={() => {
              setEditData(row.original)
              setDrawerOpen(true)
            }}
            size='small'
          >
            <i className='tabler-edit text-textSecondary' />
          </IconButton>
          <IconButton 
            onClick={() => handleDeleteClick(row.original)}
            size='small'
          >
            <i className='tabler-trash text-error' />
          </IconButton>
        </div>
      )
    }
  ], [sorting])

  const table = useReactTable({
    data,
    columns,
    pageCount: Math.ceil(totalCount / paginationState.pageSize),
    state: {
      sorting,
      pagination: paginationState
    },
    manualPagination: true,
    manualSorting: true,
    onSortingChange: setSorting,
    onPaginationChange: setPaginationState,
    getCoreRowModel: getCoreRowModel(),
  })

  const handleCloseDrawer = () => {
    setDrawerOpen(false)
    setEditData(null)
  }

  return (
    <Card>
      <CardHeader title='Daftar Cash Flow' />
      <div className='flex items-center gap-4 px-6 pb-4'>
        <CustomTextField
          fullWidth
          placeholder='Cari kode, deskripsi...'
          value={globalFilter}
          onChange={e => setGlobalFilter(e.target.value)}
          onKeyPress={e => e.key === 'Enter' && fetchData()}
        />
        <Button variant='contained' onClick={fetchData}>
          Cari
        </Button>
        <Button
          variant='contained'
          color='primary'
          startIcon={<i className='tabler-plus' />}
          onClick={() => {
            setEditData(null)
            setDrawerOpen(true)
          }}
        >
          Tambah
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
                  <div className='flex justify-center items-center gap-2'>
                    <CircularProgress size={20} />
                    <Typography>Memuat data...</Typography>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className='text-center py-8'>
                  <Typography color='textSecondary'>
                    {globalFilter ? 'Tidak ada data yang sesuai dengan pencarian' : 'Tidak ada data'}
                  </Typography>
                </td>
              </tr>
            ) : (
              table.getRowModel().rows.map(row => (
                <tr key={row.id} className='hover:bg-actionHover'>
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
      />

      <AddCashFlowDrawer
        open={drawerOpen}
        onClose={handleCloseDrawer}
        editData={editData}
        onSaved={() => {
          handleCloseDrawer()
          fetchData()
        }}
      />

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onClose={() => !isDeleting && setDeleteDialogOpen(false)}>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Apakah Anda yakin ingin menghapus transaksi{' '}
            <Typography component="span" fontWeight="bold">{itemToDelete?.code}</Typography>?
            <br />
            Tipe: <Typography component="span" fontWeight="bold" color={itemToDelete?.type === 'income' ? 'success.main' : 'error.main'}>
              {itemToDelete?.type === 'income' ? 'Pemasukan' : 'Pengeluaran'}
            </Typography>
            <br />
            Jumlah: <Typography component="span" fontWeight="bold">
              Rp {itemToDelete?.amount ? Number(itemToDelete.amount).toLocaleString('id-ID') : '0'}
            </Typography>
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteDialogOpen(false)} disabled={isDeleting}>
            Batal
          </Button>
          <Button 
            color='error' 
            onClick={confirmDelete} 
            variant='contained' 
            disabled={isDeleting}
            startIcon={isDeleting ? <CircularProgress size={16} /> : null}
          >
            {isDeleting ? 'Menghapus...' : 'Hapus'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default CashFlowListTable
