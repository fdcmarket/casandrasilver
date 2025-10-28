'use client'

import { useEffect, useMemo, useState } from 'react'

import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import classnames from 'classnames'

import Dialog from '@mui/material/Dialog'

import DialogActions from '@mui/material/DialogActions'

import DialogContent from '@mui/material/DialogContent'

import DialogContentText from '@mui/material/DialogContentText'

import DialogTitle from '@mui/material/DialogTitle'

import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import AddJenisInputBarangDrawer from './AddJenisInputBarangDrawer'
import EditJenisInputBarangDrawer from './EditJenisInputBarangDrawer'
import tableStyles from '@core/styles/table.module.css'

type MasterJenisInputBarang = {
  id: string
  code: string
  name: string
}

const columnHelper = createColumnHelper<MasterJenisInputBarang>()

const JenisInputBarangTable = () => {
  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState<MasterJenisInputBarang[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [globalFilter, setGlobalFilter] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const [paginationState, setPaginationState] = useState({
    pageIndex: 0,
    pageSize: 10
  })

  const [editDrawerOpen, setEditDrawerOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<MasterJenisInputBarang | null>(null)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<MasterJenisInputBarang | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [sorting, setSorting] = useState([{ id: 'code', desc: false }])

  const fetchData = async () => {
    setIsLoading(true)

    try {
      const params = new URLSearchParams({
        page: (paginationState.pageIndex + 1).toString(),
        limit: paginationState.pageSize.toString(),
        sortBy: sorting[0]?.id || 'code',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
        search: globalFilter
      })

      const res = await fetch(`/api/apps/casandra/master/master-jenis-input-barang?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      alert('Gagal memuat data master Jenis input barang')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting, globalFilter])

  const handleEdit = (item: MasterJenisInputBarang) => {
    setSelectedItem(item)
    setEditDrawerOpen(true)
  }

  const handleDeleteClick = (item: MasterJenisInputBarang) => {
    setItemToDelete(item)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!itemToDelete) return

    setIsDeleting(true)

    try {
      const response = await fetch(`/api/apps/casandra/master/master-jenis-input-barang/${itemToDelete.id}`, {
        method: 'DELETE'
      })

      const result = await response.json()

      if (result.success) {
        alert('Data berhasil dihapus!')
        fetchData()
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

  const cancelDelete = () => {
    setDeleteDialogOpen(false)
    setItemToDelete(null)
  }

  const handleUpdateSuccess = () => {
    setEditDrawerOpen(false)
    setSelectedItem(null)
    fetchData()
  }

  const handleAddSuccess = () => {
    setAddOpen(false)
    fetchData()
  }

  const columns = useMemo(
    () => [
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
      columnHelper.accessor('name', {
        header: 'Label',
        cell: ({ row }) => <Typography>{row.original.name}</Typography>
      }),
      columnHelper.accessor('description', {
        header: 'Keterangan',
        cell: ({ row }) => <Typography>{row.original.description}</Typography>
      }),
      columnHelper.accessor('price', {
        header: 'Harga',
        cell: ({ row }) => <Typography>{row.original.price}</Typography>
      }),
      columnHelper.accessor('fee', {
        header: 'Ongkos',
        cell: ({ row }) => <Typography>{row.original.fee}</Typography>
      }),
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) => (
          <div className='flex items-center'>
            <IconButton onClick={() => handleEdit(row.original)}>
              <i className='tabler-edit text-textSecondary' />
            </IconButton>
            <IconButton onClick={() => handleDeleteClick(row.original)}>
              <i className='tabler-trash text-error' />
            </IconButton>
          </div>
        ),
        enableSorting: false
      }
    ],
    []
  )

  const table = useReactTable({
    data,
    columns,
    state: {
      rowSelection,
      sorting
    },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true
  })

  return (
    <Card>
      <CardHeader title='Master Jenis Input Barang' />

      {/* Search and Filter Section */}
      <div className='flex flex-col gap-4 p-6'>
        <div className='flex items-center gap-4'>
          <CustomTextField
            fullWidth
            value={globalFilter}
            onChange={e => setGlobalFilter(e.target.value)}
            placeholder='Cari kode atau kadar...'
            onKeyPress={e => e.key === 'Enter' && fetchData()}
          />
          <Button variant='contained' onClick={fetchData}>
            Cari
          </Button>
        </div>
      </div>
      <Divider />

      {/* Action Buttons */}
      <div className='flex flex-wrap items-center justify-between gap-4 p-6'>
        <div className='flex items-center gap-4'>
          <CustomTextField
            select
            value={paginationState.pageSize}
            onChange={e =>
              setPaginationState(prev => ({
                ...prev,
                pageSize: Number(e.target.value),
                pageIndex: 0
              }))
            }
            className='w-[120px]'
          >
            <MenuItem value='10'>10</MenuItem>
            <MenuItem value='25'>25</MenuItem>
            <MenuItem value='50'>50</MenuItem>
          </CustomTextField>
        </div>

        <Button variant='contained' startIcon={<i className='tabler-plus' />} onClick={() => setAddOpen(true)}>
          Tambah Jenis Input Barang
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
                          'flex items-center cursor-pointer select-none': header.column.getCanSort()
                        })}
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {{
                          asc: <i className='tabler-chevron-up text-xl ml-1' />,
                          desc: <i className='tabler-chevron-down text-xl ml-1' />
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
                  <Box display='flex' justifyContent='center' alignItems='center'>
                    <CircularProgress />
                  </Box>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className='text-center py-8'>
                  Tidak ada data yang ditemukan
                </td>
              </tr>
            ) : (
              data.map((row, index) => (
                <tr key={row.id}>
                  <td>
                    <Checkbox />
                  </td>
                  <td>
                    <Typography className='font-medium' color='text.primary'>
                      {row.code}
                    </Typography>
                  </td>
                  <td>
                    <Typography>{row.name}</Typography>
                  </td>
                  <td>
                    <Typography>{row.description}</Typography>
                  </td>
                    <td>
                    <Typography>{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(row.price)}</Typography>
                    </td>
                    <td>
                    <Typography>{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(row.fee)}</Typography>
                  </td>
                  <td>
                    <div className='flex items-center'>
                      <IconButton onClick={() => handleEdit(row)}>
                        <i className='tabler-edit text-textSecondary' />
                      </IconButton>
                      <IconButton onClick={() => handleDeleteClick(row)}>
                        <i className='tabler-trash text-error' />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <TablePaginationComponent
        totalCount={totalCount}
        pageSize={paginationState.pageSize}
        currentPage={paginationState.pageIndex + 1}
        onPageChange={page =>
          setPaginationState(prev => ({
            ...prev,
            pageIndex: page - 1
          }))
        }
        onPageSizeChange={newPageSize =>
          setPaginationState(prev => ({
            ...prev,
            pageSize: newPageSize,
            pageIndex: 0
          }))
        }
        isLoading={isLoading}
      />

      <AddJenisInputBarangDrawer open={addOpen} handleClose={() => setAddOpen(false)} onSuccess={handleAddSuccess} />

      <EditJenisInputBarangDrawer
        open={editDrawerOpen}
        handleClose={() => setEditDrawerOpen(false)}
        item={selectedItem}
        onSuccess={handleUpdateSuccess}
      />

      <Dialog open={deleteDialogOpen} onClose={cancelDelete} aria-labelledby='delete-dialog-title'>
        <DialogTitle id='delete-dialog-title'>
          <Box display='flex' alignItems='center'>
            <i className='tabler-alert-triangle text-error text-xl mr-2' />
            Konfirmasi Hapus
          </Box>
        </DialogTitle>
        <DialogContent>
          <DialogContentText>
            Apakah Anda yakin ingin menghapus kadar:
            <Typography component='span' fontWeight='bold' color='primary' sx={{ ml: 1 }}>
              {itemToDelete?.code} ({itemToDelete?.name})
            </Typography>
            ?
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={cancelDelete} disabled={isDeleting} variant='tonal'>
            Batal
          </Button>
          <Button
            onClick={confirmDelete}
            disabled={isDeleting}
            color='error'
            variant='contained'
            startIcon={isDeleting ? <CircularProgress size={16} /> : null}
          >
            {isDeleting ? 'Menghapus...' : 'Hapus'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default JenisInputBarangTable
