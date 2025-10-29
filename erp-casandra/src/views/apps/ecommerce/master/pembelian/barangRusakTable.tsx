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
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Chip from '@mui/material/Chip'
import Switch from '@mui/material/Switch'
import FormControlLabel from '@mui/material/FormControlLabel'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import classnames from 'classnames'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import tableStyles from '@core/styles/table.module.css'

type DamagedItemResponse = {
  id: string
  purchase: {
    id: string
    code: string
    date: string
  }
  weight: number
  potongan: number
  quantity: number
  price: number
  status: string
  is_taken_by_owner: boolean
  created_at: string
  updated_at: string
  Item?: {
    id: string
    barcode: string
    note: string
    model: string
  }
}

const columnHelper = createColumnHelper<DamagedItemResponse>()

const DamagedItemsTable = () => {
  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState<DamagedItemResponse[]>([])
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
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])
  const [filterField, setFilterField] = useState('purchase.code')
  const [filterOperator, setFilterOperator] = useState('contains')
  const [filterValue, setFilterValue] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'taken' | 'not_taken'>('all')
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<DamagedItemResponse | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)

  // Filter options
  const filterFields = [
    { value: 'purchase.code', label: 'Kode Pembelian' },
    { value: 'Item.barcode', label: 'Barcode Item' },
    { value: 'Item.model', label: 'Model Item' },
    { value: 'weight', label: 'Berat' },
    { value: 'quantity', label: 'Quantity' }
  ]

  const filterOperators = [
    { value: 'contains', label: 'Mengandung Kata' },
    { value: 'equals', label: 'Sama Dengan' }
  ]

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: (paginationState.pageIndex + 1).toString(),
        limit: paginationState.pageSize.toString(),
        sortBy: sorting[0]?.id || 'created_at',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
        search: globalFilter,
        status: 'barang_rusak' // Hanya ambil barang rusak
      })

      if (filterValue) {
        params.append('filterField', filterField)
        params.append('filterOperator', filterOperator)
        params.append('filterValue', filterValue)
      }

      if (statusFilter !== 'all') {
        params.append('isTaken', statusFilter === 'taken' ? 'true' : 'false')
      }

      const res = await fetch(`/api/apps/casandra/damaged-items?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching damaged items:', error)
      alert('Gagal memuat data barang rusak')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting, globalFilter, filterField, filterOperator, filterValue, statusFilter])

  const handleUpdateTakenStatus = async (item: DamagedItemResponse, isTaken: boolean) => {
    setIsUpdating(true)
    try {
      const response = await fetch(`/api/apps/casandra/damaged-items/${item.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          is_taken_by_owner: isTaken
        })
      })

      const result = await response.json()

      if (result.success) {
        alert('Status berhasil diperbarui!')
        fetchData() // Refresh data
      } else {
        alert('Gagal memperbarui status: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error updating status:', error)
      alert('Gagal memperbarui status')
    } finally {
      setIsUpdating(false)
      setEditDialogOpen(false)
      setSelectedItem(null)
    }
  }

  const handleEditClick = (item: DamagedItemResponse) => {
    setSelectedItem(item)
    setEditDialogOpen(true)
  }

  const handleBulkUpdate = async (isTaken: boolean) => {
    const selectedIds = Object.keys(rowSelection)
    if (selectedIds.length === 0) {
      alert('Pilih minimal satu item untuk diperbarui')
      return
    }

    setIsUpdating(true)
    try {
      const response = await fetch('/api/apps/casandra/damaged-items/bulk-update', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ids: selectedIds,
          is_taken_by_owner: isTaken
        })
      })

      const result = await response.json()

      if (result.success) {
        alert(`${selectedIds.length} item berhasil diperbarui!`)
        setRowSelection({})
        fetchData()
      } else {
        alert('Gagal memperbarui item: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error bulk updating:', error)
      alert('Gagal memperbarui item')
    } finally {
      setIsUpdating(false)
    }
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
    columnHelper.accessor('purchase.code', {
      header: 'Kode Pembelian',
      cell: ({ row }) => (
        <Typography className='font-medium' color='text.primary'>
          {row.original.purchase.code}
        </Typography>
      )
    }),
    columnHelper.accessor('Item.barcode', {
      header: 'Barcode',
      cell: ({ row }) => (
        <Typography>
          {row.original.Item?.barcode || '-'}
        </Typography>
      )
    }),
    columnHelper.accessor('Item.model', {
      header: 'Model',
      cell: ({ row }) => (
        <Typography>
          {row.original.Item?.model || '-'}
        </Typography>
      )
    }),
    columnHelper.accessor('weight', {
      header: 'Berat (gr)',
      cell: ({ row }) => (
        <Typography>
          {row.original.weight?.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('quantity', {
      header: 'Quantity',
      cell: ({ row }) => (
        <Typography>
          {row.original.quantity}
        </Typography>
      )
    }),
    columnHelper.accessor('price', {
      header: 'Harga',
      cell: ({ row }) => (
        <Typography>
          Rp {row.original.price?.toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('is_taken_by_owner', {
      header: 'Status Ambil',
      cell: ({ row }) => (
        <Chip
          label={row.original.is_taken_by_owner ? 'Sudah Diambil' : 'Belum Diambil'}
          color={row.original.is_taken_by_owner ? 'success' : 'warning'}
          size="small"
        />
      )
    }),
    columnHelper.accessor('created_at', {
      header: 'Tanggal Input',
      cell: ({ row }) => (
        <Typography>
          {new Date(row.original.created_at).toLocaleDateString('id-ID')}
        </Typography>
      )
    }),
    {
      id: 'actions',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className='flex items-center'>
          <IconButton 
            onClick={() => handleEditClick(row.original)}
            disabled={isUpdating}
          >
            <i className='tabler-edit text-textSecondary' />
          </IconButton>
          <FormControlLabel
            control={
              <Switch
                checked={row.original.is_taken_by_owner}
                onChange={(e) => handleUpdateTakenStatus(row.original, e.target.checked)}
                disabled={isUpdating}
                size="small"
              />
            }
            label=""
          />
        </div>
      ),
      enableSorting: false
    }
  ], [isUpdating])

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

  const handleFilterApply = () => {
    setPagination(prev => ({ ...prev, pageIndex: 0 }))
    fetchData()
  }

  const handleFilterReset = () => {
    setFilterField('purchase.code')
    setFilterOperator('contains')
    setFilterValue('')
    setStatusFilter('all')
    setPagination(prev => ({ ...prev, pageIndex: 0 }))
  }

  return (
    <Card>
      <CardHeader title="Pengelolaan Barang Rusak" />
      
      {/* Filters */}
      <div className='flex flex-col gap-4 p-6'>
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

            <CustomTextField
              select
              label='Status Ambil'
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className='min-w-[150px]'
            >
              <MenuItem value='all'>Semua Status</MenuItem>
              <MenuItem value='taken'>Sudah Diambil</MenuItem>
              <MenuItem value='not_taken'>Belum Diambil</MenuItem>
            </CustomTextField>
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
            color='success'
            variant='tonal'
            startIcon={<i className='tabler-check' />}
            onClick={() => handleBulkUpdate(true)}
            disabled={isUpdating || Object.keys(rowSelection).length === 0}
          >
            Tandai Sudah Diambil
          </Button>
          
          <Button
            color='warning'
            variant='tonal'
            startIcon={<i className='tabler-clock' />}
            onClick={() => handleBulkUpdate(false)}
            disabled={isUpdating || Object.keys(rowSelection).length === 0}
          >
            Tandai Belum Diambil
          </Button>
        </div>

        <Box display="flex" alignItems="center" gap={2}>
          <Typography variant='body2' color='text.secondary'>
            Total: {totalCount} barang rusak
          </Typography>
        </Box>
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
                  Tidak ada data barang rusak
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

      {/* Edit Dialog */}
      <Dialog
        open={editDialogOpen}
        onClose={() => setEditDialogOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Edit Status Barang Rusak
        </DialogTitle>
        <DialogContent>
          {selectedItem && (
            <Box>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Kode Pembelian: <strong>{selectedItem.purchase.code}</strong>
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Barcode: <strong>{selectedItem.Item?.barcode || '-'}</strong>
              </Typography>
              <Typography variant="body2" color="text.secondary" gutterBottom>
                Berat: <strong>{selectedItem.weight} gr</strong>
              </Typography>
              
              <FormControlLabel
                control={
                  <Switch
                    checked={selectedItem.is_taken_by_owner}
                    onChange={(e) => {
                      setSelectedItem({
                        ...selectedItem,
                        is_taken_by_owner: e.target.checked
                      })
                    }}
                  />
                }
                label={selectedItem.is_taken_by_owner ? "Sudah Diambil oleh Owner" : "Belum Diambil oleh Owner"}
                sx={{ mt: 2 }}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditDialogOpen(false)}>
            Batal
          </Button>
          <Button 
            variant="contained" 
            onClick={() => handleUpdateTakenStatus(selectedItem!, selectedItem!.is_taken_by_owner)}
            disabled={isUpdating}
            startIcon={isUpdating ? <CircularProgress size={16} /> : null}
          >
            {isUpdating ? 'Memperbarui...' : 'Simpan'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default DamagedItemsTable
