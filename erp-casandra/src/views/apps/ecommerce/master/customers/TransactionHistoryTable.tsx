'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'next/navigation'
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
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import classnames from 'classnames'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import TransactionDetailModal from './TransactionDetailModal'
import tableStyles from '@core/styles/table.module.css'

type TransactionHistoryResponse = {
  id: string
  code: string
  date: string
  totalItems: number
  totalAmount: number
  paidAmount: number
  changeAmount: number
  discount: number
  status: string
  paymentType: string
  bank?: string
  paymentDate?: string
  created_at: string
  items: Array<{
    id: string
    itemCode?: string
    itemType?: string
    kadar?: number
    weight?: number
    quantity: number
    price: number
    cutting_fee: number
    subtotal: number
  }>
}

const columnHelper = createColumnHelper<TransactionHistoryResponse>()

const TransactionHistoryTable = () => {
  const [data, setData] = useState<TransactionHistoryResponse[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [globalFilter, setGlobalFilter] = useState('')
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [selectedTransaction, setSelectedTransaction] = useState<TransactionHistoryResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [paginationState, setPaginationState] = useState({
    pageIndex: 0,
    pageSize: 10
  })
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])
  
  const { lang: locale } = useParams()

  // In a real app, you would get customerId from auth/session
  // For now, we'll use a mock customer ID or get it from URL params
  const [customerId, setCustomerId] = useState('')

  useEffect(() => {
    // Get customer ID from session or URL
    // This is a mock - replace with actual implementation
    const fetchCustomerInfo = async () => {
      try {
        // Mock customer ID - in real app, get from auth session
        const mockCustomerId = 'cust_123' // Replace with actual customer ID
        setCustomerId(mockCustomerId)
      } catch (error) {
        console.error('Error fetching customer info:', error)
      }
    }

    fetchCustomerInfo()
  }, [])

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

  const handleViewDetails = (transaction: TransactionHistoryResponse) => {
    setSelectedTransaction(transaction)
    setDetailModalOpen(true)
  }

  const fetchData = async () => {
    if (!customerId) return
    
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: (paginationState.pageIndex + 1).toString(),
        limit: paginationState.pageSize.toString(),
        sortBy: sorting[0]?.id || 'created_at',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
        search: globalFilter,
        customerId: customerId
      })

      const res = await fetch(`/api/apps/casandra/customer/history?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching transaction history:', error)
      alert('Gagal memuat riwayat transaksi')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (customerId) {
      fetchData()
    }
  }, [paginationState.pageIndex, paginationState.pageSize, sorting, globalFilter, customerId])

  const getStatusChip = (status: string) => {
    const statusConfig: { [key: string]: { color: 'success' | 'warning' | 'error' | 'info', label: string } } = {
      'Completed': { color: 'success', label: 'Selesai' },
      'Paid': { color: 'success', label: 'Lunas' },
      'Pending': { color: 'warning', label: 'Pending' },
      'Cancelled': { color: 'error', label: 'Dibatalkan' },
      'Processing': { color: 'info', label: 'Diproses' }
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

  const getPaymentChip = (paymentType: string) => {
    const paymentConfig: { [key: string]: { color: 'success' | 'primary' | 'secondary', label: string } } = {
      'Cash': { color: 'success', label: 'Tunai' },
      'Transfer': { color: 'primary', label: 'Transfer' },
      'Credit': { color: 'secondary', label: 'Kredit' }
    }

    const config = paymentConfig[paymentType] || { color: 'primary', label: paymentType }
    
    return (
      <Chip 
        label={config.label} 
        color={config.color} 
        size="small" 
        variant="outlined"
      />
    )
  }

  const columns = useMemo(() => [
    columnHelper.accessor('code', {
      header: 'Kode Transaksi',
      cell: ({ row }) => (
        <Typography className='font-medium' color='text.primary'>
          {row.original.code}
        </Typography>
      )
    }),
    columnHelper.accessor('date', {
      header: 'Tanggal',
      cell: ({ row }) => (
        <Typography>
          {new Date(row.original.date).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
          })}
        </Typography>
      )
    }),
    columnHelper.accessor('totalItems', {
      header: 'Jumlah Item',
      cell: ({ row }) => (
        <Typography textAlign="center">
          {row.original.totalItems}
        </Typography>
      )
    }),
    columnHelper.accessor('totalAmount', {
      header: 'Total Belanja',
      cell: ({ row }) => (
        <Typography fontWeight="bold">
          {new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR'
          }).format(row.original.totalAmount)}
        </Typography>
      )
    }),
    columnHelper.accessor('discount', {
      header: 'Diskon',
      cell: ({ row }) => (
        <Typography color="text.secondary">
          {row.original.discount > 0 ? (
            new Intl.NumberFormat('id-ID', {
              style: 'currency',
              currency: 'IDR'
            }).format(row.original.discount)
          ) : (
            '-'
          )}
        </Typography>
      )
    }),
    columnHelper.accessor('paymentType', {
      header: 'Pembayaran',
      cell: ({ row }) => getPaymentChip(row.original.paymentType)
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ row }) => getStatusChip(row.original.status)
    }),
    {
      id: 'actions',
      header: 'Aksi',
      cell: ({ row }) => (
        <div className='flex items-center gap-1'>
          <Button
            variant='outlined'
            size='small'
            onClick={() => handleViewDetails(row.original)}
            startIcon={<i className='tabler-eye' />}
          >
            Detail
          </Button>
        </div>
      ),
      enableSorting: false
    }
  ], [data])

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
      <CardHeader 
        title="Riwayat Transaksi" 
        subheader="Lihat semua transaksi yang pernah Anda lakukan"
      />
      <div className='flex flex-col gap-4 p-6'>
        {/* Global Search */}
        <div className='flex items-center gap-4'>
          <CustomTextField
            fullWidth
            value={globalFilter}
            onChange={e => setGlobalFilter(e.target.value)}
            placeholder='Cari kode transaksi...'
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
            startIcon={<i className='tabler-download' />}
          >
            Unduh
          </Button>
        </div>

        <Typography variant='body2' color='text.secondary'>
          Total {totalCount} transaksi ditemukan
        </Typography>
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
                  <Box textAlign="center" py={4}>
                    <i className='tabler-shopping-cart text-4xl text-textSecondary mb-2' />
                    <Typography variant="body1" color="text.secondary">
                      Belum ada transaksi
                    </Typography>
                    <Typography variant="body2" color="text.secondary" mt={1}>
                      Transaksi yang Anda lakukan akan muncul di sini
                    </Typography>
                  </Box>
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

      {/* Transaction Detail Modal */}
      <TransactionDetailModal
        open={detailModalOpen}
        handleClose={() => setDetailModalOpen(false)}
        transaction={selectedTransaction}
      />
    </Card>
  )
}

export default TransactionHistoryTable