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
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import classnames from 'classnames'
import CustomTextField from '@core/components/mui/TextField'
import OptionMenu from '@core/components/option-menu'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import AddStockDrawer from './AddUStokDrawer'
import EditStockDrawer from './EditStokDrawer'
import tableStyles from '@core/styles/table.module.css'

import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'
import { useRouter } from 'next/navigation'


// Tambahkan tipe untuk item detail
type ItemDetail = {
  id: string
  code: string
  barcode: string
  berat: number
  item_type: {
    id: string
    code: string
    name: string
  }
  kadar: {
    id: string
    code: string
    rate: number
    price: number
  }
  model: string
  note: string
  quantity: number
  availableStock: number
  status: string
  restockCount: number
  isNew: boolean
  stockItemCode: string
  stockItemCodeId: string
  price: number
  fee: number
}

type StockItemResponse = {
  id: string
  code: string
  berat: number
  image_path_url: string | null
  item_type: { id: string; code: string; name: string }
  kadar: { id: string; code: string; price: number }
  created_by: { id: string; name: string; email: string }
  created_at: string
}

const columnHelper = createColumnHelper<StockItemResponse>()

const ProductListTable = () => {
  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState<StockItemResponse[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [globalFilter, setGlobalFilter] = useState('')
  const [addUserOpen, setAddUserOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10
  })
  const [paginationState, setPaginationState] = useState({
    pageIndex: 0,
    pageSize: 10
  })
  const [editDrawerOpen, setEditDrawerOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<StockItemResponse | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<StockItemResponse | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)  
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])
  const [filterField, setFilterField] = useState('code')
  const [filterOperator, setFilterOperator] = useState('contains')
  const [filterValue, setFilterValue] = useState('')
  
  // State untuk detail dialog
  const [detailDialogOpen, setDetailDialogOpen] = useState(false)
  const [selectedStockItemId, setSelectedStockItemId] = useState<string | null>(null)
  const [itemDetails, setItemDetails] = useState<ItemDetail[]>([])
  const [isLoadingDetails, setIsLoadingDetails] = useState(false)
  const router = useRouter()
  const { lang: locale } = useParams()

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
      pageIndex: 0 // Reset ke halaman pertama
    }))
  }

  // Fungsi untuk handle edit
  const handleEdit = (item: StockItemResponse) => {
    setSelectedItem(item)
    setEditDrawerOpen(true)
  }

  // Fungsi untuk handle view details
  const handleViewDetails = async (stockItemId: string) => {
    setSelectedStockItemId(stockItemId)
    setIsLoadingDetails(true)
    setDetailDialogOpen(true)
    
    try {
      const response = await fetch(`/api/apps/casandra/stock/items?search=${stockItemId}&limit=100`)
      const result = await response.json()
      
      if (result.success) {
        setItemDetails(result.data)
      } else {
        console.error('Error fetching details:', result.error)
        setItemDetails([])
      }
    } catch (error) {
      console.error('Error fetching item details:', error)
      setItemDetails([])
    } finally {
      setIsLoadingDetails(false)
    }
  }

  // Fungsi untuk handle delete click
  const handleDeleteClick = (item: StockItemResponse) => {
    setItemToDelete(item)
    setDeleteDialogOpen(true)
  }

  // Fungsi untuk konfirmasi delete
  const confirmDelete = async () => {
    if (!itemToDelete) return
    
    setIsDeleting(true)
    try {
      const response = await fetch(`/api/apps/casandra/stock/${itemToDelete.id}`, {
        method: 'DELETE'
      })
      
      const result = await response.json()
      
      if (result.success) {
        alert('Data berhasil dihapus!')
        fetchData() // Refresh data
      } else {
        alert('Gagal menghapus data: ' + (result.error || 'Unknown error'))
      }
    } catch (error) {
      console.error('Error deleting item:', error)
      alert('Gagal menghapus data')
    } finally {
      setIsDeleting(false)
      setDeleteDialogOpen(false)
      setItemToDelete(null)
    }
  }

  // Fungsi untuk cancel delete
  const cancelDelete = () => {
    setDeleteDialogOpen(false)
    setItemToDelete(null)
  }

  // Fungsi untuk handle update success
  const handleUpdateSuccess = () => {
    setEditDrawerOpen(false)
    setSelectedItem(null)
    fetchData() // Refresh data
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

      const res = await fetch(`/api/apps/casandra/stock/list?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      alert('Gagal memuat data stok')
    } finally {
      setIsLoading(false)
    }
  }

  // Fetch data when component mounts or when dependencies change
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
    columnHelper.accessor('code', {
      header: 'Kode',
      cell: ({ row }) => (
        <div className='flex items-center gap-4'>
          <div className='flex flex-col'>
            <Typography className='font-medium' color='text.primary'>
              {row.original.code}
            </Typography>
          </div>
        </div>
      )
    }),
    columnHelper.accessor('item_type.code', {
      header: 'Jenis barang',
      cell: ({ row }) => (
        <div className='flex items-center gap-2'>
          <Typography color='text.primary'>{row.original.item_type?.name}</Typography>
        </div>
      )
    }),
    columnHelper.accessor('berat', {
      header: 'Berat (gram)',
      cell: ({ row }) => <Typography>{row.original.berat}</Typography>
    }),
    columnHelper.accessor('kadar.rate', {
      header: 'Kadar',
      cell: ({ row }) => (
        <Typography>
          {row.original.kadar?.rate}
        </Typography>
      )
    }),
    columnHelper.accessor('totalQuantity', {
      header: 'Stok Masuk',
      cell: ({ row }) => <Typography>{row.original.totalQuantity}</Typography>
    }),
    columnHelper.accessor('totalStok', {
      header: 'Stok',
      cell: ({ row }) => <Typography>{row.original.totalStok}</Typography>
    }),
    columnHelper.accessor('totalSales', {
      header: 'Terjual',
      cell: ({ row }) => <Typography>{row.original.totalSales}</Typography>
    }),
    columnHelper.accessor('totalStockOut', {
      header: 'Stok Keluar',
      cell: ({ row }) => <Typography>{row.original.totalStockOut}</Typography>
    }),
    columnHelper.accessor('totalHilang', {
      header: 'Stok Hilang',
      cell: ({ row }) => <Typography>{row.original.totalHilang}</Typography>
    }),
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className='flex items-center'>
            <IconButton 
              onClick={() => router.push(`/${locale}/apps/barang/stok/${row.original.id}`)} 
              title='Lihat Detail'
            >
              <i className='tabler-eye text-info' />
            </IconButton>
            <IconButton onClick={() => handleEdit(row.original)} title='Edit'>
              <i className='tabler-edit text-textSecondary' />
            </IconButton>
            <IconButton onClick={() => handleDeleteClick(row.original)} title='Hapus'>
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
    setPagination(prev => ({ ...prev, pageIndex: 0 })) // Reset to first page when filtering
    fetchData()
  }

  const handleFilterReset = () => {
    setFilterField('code')
    setFilterOperator('contains')
    setFilterValue('')
    setPagination(prev => ({ ...prev, pageIndex: 0 }))
  }

  return (
    <Card>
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
          onClick={() => setAddUserOpen(true)}
        >
          Tambah Stok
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
                  Tidak ada data yang ditemukan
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

      <AddStockDrawer
        open={addUserOpen}
        handleClose={() => setAddUserOpen(false)}
        onSuccess={fetchData}
      />
      
      <EditStockDrawer
        open={editDrawerOpen}
        handleClose={() => setEditDrawerOpen(false)}
        item={selectedItem}
        onSuccess={handleUpdateSuccess}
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
            Konfirmasi Hapus
          </Box>
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Apakah Anda yakin ingin menghapus item dengan kode: 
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

      {/* Detail Dialog */}
      <Dialog
        open={detailDialogOpen}
        onClose={() => setDetailDialogOpen(false)}
        aria-labelledby="detail-dialog-title"
        maxWidth="lg"
        fullWidth
        PaperProps={{
          sx: {
            minWidth: '800px',
            maxWidth: '1200px'
          }
        }}
      >
        <DialogTitle id="detail-dialog-title" sx={{ pb: 2 }}>
          <Box display="flex" alignItems="center">
            <i className='tabler-list-details text-info text-xl mr-2' />
            Detail Items - Stock Item ID: {selectedStockItemId}
          </Box>
        </DialogTitle>
        <DialogContent>
          {isLoadingDetails ? (
            <Box display="flex" justifyContent="center" alignItems="center" py={4}>
              <CircularProgress />
              <Typography sx={{ ml: 2 }}>Memuat detail items...</Typography>
            </Box>
          ) : itemDetails.length === 0 ? (
            <Typography textAlign="center" py={4}>
              Tidak ada item ditemukan untuk stock item ini.
            </Typography>
          ) : (
            <Box sx={{ maxHeight: '60vh', overflow: 'auto' }}>
              <table className={tableStyles.table} style={{ width: '100%' }}>
                <thead>
                  <tr>
                    <th>Barcode</th>
                    <th>Kode</th>
                    <th>Jenis</th>
                    <th>Kadar</th>
                    <th>Berat (gram)</th>
                    <th>Model</th>
                    <th>Quantity</th>
                    <th>Harga</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {itemDetails.map((item) => (
                    <tr key={item.id}>
                      <td>{item.barcode}</td>
                      <td>
                        <Typography fontWeight="medium">
                          {item.code}
                        </Typography>
                      </td>
                      <td>{item.item_type?.name}</td>
                      <td>{item.kadar?.rate}</td>
                      <td>{item.berat}</td>
                      <td>{item.model}</td>
                      <td>{item.quantity}</td>
                      <td>
                        <Typography color="primary" fontWeight="medium">
                          Rp {item.price.toLocaleString('id-ID')}
                        </Typography>
                      </td>
                      <td>
                        <Box
                          sx={{
                            display: 'inline-block',
                            px: 2,
                            py: 0.5,
                            borderRadius: 1,
                            backgroundColor: item.status === 'active' ? 'success.light' : 'error.light',
                            color: item.status === 'active' ? 'success.dark' : 'error.dark',
                            fontSize: '0.75rem',
                            fontWeight: 'bold'
                          }}
                        >
                          {item.status}
                        </Box>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 3 }}>
          <Button 
            onClick={() => setDetailDialogOpen(false)}
            variant='tonal'
            size='medium'
          >
            Tutup
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default ProductListTable