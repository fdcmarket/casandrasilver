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
import Chip from '@mui/material/Chip'
import LinearProgress from '@mui/material/LinearProgress'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import tableStyles from '@core/styles/table.module.css'

type StockOpnameResponse = {
  id: string
  code: string
  date: string
  status: string
  notes?: string
  created_at: string
  totalQuantity: number
  totalWeight: number
  actualTotalQuantity: number
  actualTotalWeight: number
  adjustmentRequired: boolean
  adjustmentRequested: boolean
  completedCount: number
  itemsWithVariance: number
  progress: number
  createdBy: { id: string; name: string; email: string }
  approvedBy?: { id: string; name: string; email: string }
  details: Array<{
    id: string
    systemWeight: number
    systemQuantity: number
    actualWeight: number | null
    actualQuantity: number | null
    variance: number | null
    stockItem: {
      code: string
      barcode: string
      item_type: { code: string; name: string }
      kadar: { code: string; rate: number }
    }
  }>
}

const columnHelper = createColumnHelper<StockOpnameResponse>()

const StockOpnameListTable = () => {
  const [data, setData] = useState<StockOpnameResponse[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [paginationState, setPaginationState] = useState({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])
  const [statusFilter, setStatusFilter] = useState('')

  const { lang: locale } = useParams()
  const router = useRouter()

  // Status options for filter
  const statusOptions = [
    { value: '', label: 'Semua Status' },
    { value: 'draft', label: 'Draft' },
    { value: 'active', label: 'Aktif' },
    { value: 'completed', label: 'Selesai' },
    { value: 'approved', label: 'Disetujui' }
  ]

  // Fetch data function
  const fetchData = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: (paginationState.pageIndex + 1).toString(),
        limit: paginationState.pageSize.toString(),
        sortBy: sorting[0]?.id || 'created_at',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc'
      })

      if (statusFilter) {
        params.append('status', statusFilter)
      }

      const res = await fetch(`/api/apps/casandra/stock-opname?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      alert('Gagal memuat data stok opname')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting, statusFilter])

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'default'
      case 'active': return 'primary'
      case 'completed': return 'warning'
      case 'approved': return 'success'
      default: return 'default'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return 'Draft'
      case 'active': return 'Aktif'
      case 'completed': return 'Selesai'
      case 'approved': return 'Disetujui'
      default: return status
    }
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
      header: 'Kode Stok Opname',
      cell: ({ row }) => (
        <Typography className='font-medium'>
          {row.original.code}
        </Typography>
      )
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ row }) => (
        <Chip 
          label={getStatusLabel(row.original.status)} 
          color={getStatusColor(row.original.status)}
          size="small"
        />
      )
    }),
    columnHelper.accessor('progress', {
      header: 'Progress',
      cell: ({ row }) => (
        <Box sx={{ width: '100%', minWidth: 100 }}>
          <Typography variant="body2" sx={{ mb: 0.5 }}>
            {row.original.completedCount}/{row.original.totalQuantity} ({Math.round(row.original.progress)}%)
          </Typography>
          <LinearProgress 
            variant="determinate" 
            value={row.original.progress} 
            color={row.original.progress === 100 ? 'success' : 'primary'}
          />
        </Box>
      )
    }),
    columnHelper.accessor('itemsWithVariance', {
      header: 'Selisih',
      cell: ({ row }) => (
        <Typography color={row.original.itemsWithVariance > 0 ? 'error' : 'text.primary'}>
          {row.original.itemsWithVariance} item
        </Typography>
      )
    }),
    columnHelper.accessor('totalWeight', {
      header: 'Total Berat (g)',
      cell: ({ row }) => (
        <Typography>
          {Number(row.original.totalWeight).toLocaleString('id-ID')}
        </Typography>
      )
    }),
    columnHelper.accessor('createdBy.name', {
      header: 'Dibuat Oleh',
      cell: ({ row }) => (
        <Typography>
          {row.original.createdBy?.name || '-'}
        </Typography>
      )
    }),
    {
      id: 'actions',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className='flex items-center'>
          <IconButton onClick={() => router.push(`/apps/casandra/stok/stok-opname/view/${row.original.id}`)}>
            <i className='tabler-eye text-primary' />
          </IconButton>
          
          {row.original.status === 'draft' && (
            <IconButton onClick={() => router.push(`/apps/casandra/stok/stok-opname/input/${row.original.id}`)}>
              <i className='tabler-edit text-warning' />
            </IconButton>
          )}
          
          {row.original.status === 'active' && (
            <IconButton onClick={() => router.push(`/apps/casandra/stok/stok-opname/input/${row.original.id}`)}>
              <i className='tabler-clipboard-check text-success' />
            </IconButton>
          )}
          
          <IconButton onClick={() => router.push(`/apps/casandra/stok/stok-opname/print/${row.original.id}`)}>
            <i className='tabler-printer text-info' />
          </IconButton>
        </div>
      )
    }
  ], [router])

  const table = useReactTable({
    data,
    columns,
    state: { 
      sorting,
      pagination: paginationState
    },
    onSortingChange: setSorting,
    onPaginationChange: setPaginationState,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.ceil(totalCount / paginationState.pageSize),
    autoResetPageIndex: false
  })

  return (
    <Card>
      <CardHeader title='Daftar Stok Opname' />
      
      {/* Action Buttons and Filters */}
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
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
          
          <CustomTextField
            select
            value={statusFilter}
            onChange={e => {
              setStatusFilter(e.target.value)
              setPaginationState(prev => ({ ...prev, pageIndex: 0 }))
            }}
            className='w-[150px]'
            label='Filter Status'
          >
            {statusOptions.map(option => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </CustomTextField>
          
          <Button
            color='secondary'
            variant='tonal'
            startIcon={<i className='tabler-upload' />}
          >
            Export
          </Button>
        </Box>

        <Button
          variant='contained'
          startIcon={<i className='tabler-plus' />}
          onClick={() => router.push(`/apps/casandra/stok/stok-opname/create`)}
        >
          Buat Stok Opname
        </Button>
      </Box>
      <Divider />

      {/* Table */}
      <div className='overflow-x-auto'>
        <table className={tableStyles.table}>
          <thead>
            {table.getHeaderGroups().map(headerGroup => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map(header => (
                  <th key={header.id}>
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
                  Tidak ada data stok opname yang ditemukan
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
    </Card>
  )
}

export default StockOpnameListTable
