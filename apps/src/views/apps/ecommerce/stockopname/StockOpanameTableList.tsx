'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import tableStyles from '@core/styles/table.module.css'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import { useSession } from 'next-auth/react'
type StockOpnameResponse = {
  id: string
  code: string
  date: string
  status: string
  totalQuantity: number
  totalWeight: number
  actualTotalQuantity: number
  actualTotalWeight: number
  createdBy: { id: string; name: string; email: string }
}

const columnHelper = createColumnHelper<StockOpnameResponse>()

const StockOpnameListTable = () => {
  const [data, setData] = useState<StockOpnameResponse[]>([])
  const { data: session } = useSession()
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const [paginationState, setPaginationState] = useState({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])
  const { lang: locale } = useParams()
  const router = useRouter()

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'approve' | 'rollback' | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loadingAction, setLoadingAction] = useState(false)
  const fetchData = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: (paginationState.pageIndex + 1).toString(),
        limit: paginationState.pageSize.toString(),
        sortBy: sorting[0]?.id || 'created_at',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc'
      })
      const res = await fetch(`/api/apps/casandra/stock-opname?${params}`)
      const json = await res.json()
      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting])

  const columns = useMemo(() => [
    columnHelper.accessor('date', {
      header: 'Tanggal',
      cell: ({ row }) => new Date(row.original.date).toLocaleDateString('id-ID')
    }),
    columnHelper.accessor('code', {
      header: 'Kode',
      cell: ({ row }) => <b>{row.original.code}</b>
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ row }) => row.original.status
    }),
    columnHelper.accessor('totalQuantity', {
      header: 'System Qty',
      cell: ({ row }) => row.original.totalQuantity
    }),
    columnHelper.accessor('actualTotalQuantity', {
      header: 'Aktual Qty',
      cell: ({ row }) => row.original.actualTotalQuantity
    }),
    columnHelper.accessor('totalWeight', {
      header: 'System Berat',
      cell: ({ row }) => row.original.totalWeight.toLocaleString('id-ID')
    }),
    columnHelper.accessor('actualTotalWeight', {
      header: 'Aktual Berat',
      cell: ({ row }) => row.original.actualTotalWeight.toLocaleString('id-ID')
    }),
    columnHelper.accessor('createdBy.name', {
      header: 'Operator',
      cell: ({ row }) => row.original.createdBy?.name || '-'
    }),
    columnHelper.accessor('totalScanned', {
      header: 'Barcode Checked',
      cell: ({ row }) => row.original.totalScanned || 0
    }),
    columnHelper.accessor('missingCount', {
      header: 'Hilang',
      cell: ({ row }) => row.original.missingCount || 0
    }),
    columnHelper.accessor('soldCount', {
      header: 'Terjual',
      cell: ({ row }) => row.original.soldCount || 0
    }),    
    {
      id: 'actions',
      header: 'Aksi',
      cell: ({ row }) => {
        const disabled = row.original.status !== 'active' // ❗Disable kalau bukan aktif
      
        return (
          <div className='flex items-center'>
            <IconButton
              disabled={disabled || loadingAction}
              onClick={() => {
                if (disabled) return
                setSelectedId(row.original.id)
                setConfirmAction('approve')
                setConfirmOpen(true)
              }}
            >
              <i className={`tabler-check ${disabled ? 'text-gray-400' : ''}`} />
            </IconButton>

            <IconButton
              disabled={disabled || loadingAction}
              onClick={() => {
                if (disabled) return
                setSelectedId(row.original.id)
                setConfirmAction('rollback')
                setConfirmOpen(true)
              }}
            >
              <i className={`tabler-rotate-ccw ${disabled ? 'text-gray-400' : ''}`} />
            </IconButton>
      
            <IconButton onClick={() => router.push(`/apps/casandra/stok/stokopname/view/${row.original.id}`)}>
              <i className='tabler-eye text-primary' />
            </IconButton>
      
            <IconButton onClick={() => router.push(`/apps/casandra/stok/stokopname/print/${row.original.id}`)}>
              <i className='tabler-printer text-info' />
            </IconButton>
          </div>
        )
      }
      
    }
  ], [data, router])

  const table = useReactTable({
    data,
    columns,
    state: { sorting, pagination: paginationState },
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
      <Box sx={{ p: 3, display: 'flex', justifyContent: 'space-between' }}>
        <CustomTextField
          select
          value={paginationState.pageSize}
          onChange={e => setPaginationState(prev => ({ ...prev, pageSize: Number(e.target.value), pageIndex: 0 }))}
          className='w-[120px]'
        >
          <option value='10'>10</option>
          <option value='25'>25</option>
          <option value='50'>50</option>
        </CustomTextField>
        <Button variant='contained' startIcon={<i className='tabler-plus' />}
          onClick={() => router.push(`/apps/casandra/stok/stokopname/create`)}>
          Tambah Stock Opname
        </Button>
      </Box>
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
              <tr><td colSpan={columns.length}><CircularProgress /></td></tr>
            ) : table.getRowModel().rows.length === 0 ? (
              <tr><td colSpan={columns.length}>Tidak ada data</td></tr>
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
            onPageChange={p => setPaginationState(prev => ({ ...prev, pageIndex: p - 1 }))}
            onPageSizeChange={s => setPaginationState({ pageIndex: 0, pageSize: s })}
            isLoading={isLoading}
          />
        )}
        count={totalCount}
        rowsPerPage={paginationState.pageSize}
        page={paginationState.pageIndex}
        onPageChange={(_, p) => setPaginationState(prev => ({ ...prev, pageIndex: p }))}
      />
      
      {/* Popup Konfirmasi */}
<Dialog open={confirmOpen} onClose={() => !loadingAction && setConfirmOpen(false)}>
  <DialogTitle>
    {confirmAction === 'approve' ? 'Konfirmasi Approve' : 'Konfirmasi Rollback'}
  </DialogTitle>
  <DialogContent>
    <Typography>
      Apakah Anda yakin ingin {confirmAction === 'approve' ? 'menyetujui' : 'membatalkan'} stok opname ini?
    </Typography>
  </DialogContent>
  <DialogActions>
    <Button disabled={loadingAction} onClick={() => setConfirmOpen(false)}>Batal</Button>
    <Button
      variant='contained'
      color={confirmAction === 'approve' ? 'success' : 'warning'}
      disabled={loadingAction}
      onClick={async () => {
        try {
          setLoadingAction(true)
          const endpoint = `/api/apps/casandra/stock-opname/${selectedId}/${confirmAction}`
          const res = await fetch(endpoint, { 
            method: 'POST',
            body: JSON.stringify({ userEmail: session?.user?.email }),
            headers: { 'Content-Type': 'application/json' },
          })
          const json = await res.json()
          if (json.success) {
            setConfirmOpen(false)
            router.refresh()
          } else {
            alert('Gagal memproses aksi')
          }
        } catch (err) {
          console.error(err)
          alert('Terjadi kesalahan server')
        } finally {
          setLoadingAction(false)
        }
      }}
    >
      {loadingAction ? (
        <CircularProgress size={20} color='inherit' />
      ) : (
        'Ya, Lanjutkan'
      )}
    </Button>
  </DialogActions>
</Dialog>
    </Card>
    
  )
}

export default StockOpnameListTable
