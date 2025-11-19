'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import Divider from '@mui/material/Divider'
import Chip from '@mui/material/Chip'
import Grid from '@mui/material/Grid'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import CustomTextField from '@core/components/mui/TextField'
import tableStyles from '@core/styles/table.module.css'

type StockItemDetail = {
  id: string
  code: string
  berat: number
  image_path_url: string | null
  item_type: {
    id: string
    code: string
    name: string
  } | null
  kadar: {
    id: string
    code: string
    rate: number
    price: number
  } | null
  created_by: {
    id: string
    name: string
    email: string
  } | null
  created_at: string
  total_items: number
  total_quantity: number
}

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
  created_at: string
  updated_at: string
}

type PaginationData = {
  page: number
  limit: number
  totalCount: number
  totalPages: number
}

// Fungsi untuk mendapatkan warna berdasarkan status
const getStatusColor = (status: string) => {
  switch (status) {
    case 'stok':
      return 'success'
    case 'barang_terjual':
      return 'primary'
    case 'stok_keluar':
      return 'warning'
    case 'barang_hilang':
      return 'error'
    case 'active':
      return 'success'
    default:
      return 'default'
  }
}

// Fungsi untuk mendapatkan variant berdasarkan status
const getStatusVariant = (status: string) => {
  switch (status) {
    case 'stok':
      return 'filled'
    case 'barang_terjual':
      return 'outlined'
    case 'stok_keluar':
      return 'outlined'
    case 'barang_hilang':
      return 'filled'
    case 'active':
      return 'filled'
    default:
      return 'outlined'
  }
}

// Fungsi untuk mendapatkan label yang lebih user-friendly
const getStatusLabel = (status: string) => {
  switch (status) {
    case 'stok':
      return 'Tersedia'
    case 'barang_terjual':
      return 'Terjual'
    case 'stok_keluar':
      return 'Stok Keluar'
    case 'barang_hilang':
      return 'Hilang'
    case 'active':
      return 'Aktif'
    default:
      return status
  }
}

// Options untuk status filter
const statusOptions = [
  { value: '', label: 'Semua Status' },
  { value: 'stok', label: 'Tersedia' },
  { value: 'barang_terjual', label: 'Terjual' },
  { value: 'stok_keluar', label: 'Stok Keluar' },
  { value: 'barang_hilang', label: 'Hilang' },
  { value: 'active', label: 'Aktif' }
]

export default function StockItemDetailPage({ id }: { id: string }) {
  const params = useParams()
  const router = useRouter()
  const stockItemId = id
  const locale = params.lang as string

  const [stockItem, setStockItem] = useState<StockItemDetail | null>(null)
  const [items, setItems] = useState<ItemDetail[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // State untuk pagination dan filter
  const [pagination, setPagination] = useState<PaginationData>({
    page: 1,
    limit: 10,
    totalCount: 0,
    totalPages: 0
  })
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortBy, setSortBy] = useState('created_at')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  const fetchStockItemDetails = async () => {
    setIsLoading(true)
    setError(null)
    
    try {
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        sortBy,
        sortOrder,
        ...(searchTerm && { search: searchTerm }),
        ...(statusFilter && { status: statusFilter })
      })

      const response = await fetch(`/api/apps/casandra/stock/${stockItemId}/items?${params}`)
      const result = await response.json()
      
      if (result.success) {
        setStockItem(result.data.stock_item)
        setItems(result.data.items)
        setPagination(result.data.pagination)
      } else {
        setError(result.error || 'Gagal memuat data')
      }
    } catch (error) {
      console.error('Error fetching stock item details:', error)
      setError('Terjadi kesalahan saat memuat data')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (stockItemId) {
      fetchStockItemDetails()
    }
  }, [stockItemId, pagination.page, pagination.limit, sortBy, sortOrder])

  // Handler untuk perubahan page
  const handlePageChange = (event: React.MouseEvent<HTMLButtonElement> | null, newPage: number) => {
    setPagination(prev => ({ ...prev, page: newPage + 1 }))
  }

  // Handler untuk perubahan limit
  const handleLimitChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const newLimit = parseInt(event.target.value)
    setPagination(prev => ({ ...prev, limit: newLimit, page: 1 }))
  }

  // Handler untuk search
  const handleSearch = () => {
    setPagination(prev => ({ ...prev, page: 1 }))
    fetchStockItemDetails()
  }

  // Handler untuk reset filter
  const handleResetFilter = () => {
    setSearchTerm('')
    setStatusFilter('')
    setSortBy('created_at')
    setSortOrder('desc')
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  // Handler untuk sorting
  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortOrder('asc')
    }
    setPagination(prev => ({ ...prev, page: 1 }))
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0
    }).format(amount)
  }

  // Render sorting indicator
  const renderSortIndicator = (column: string) => {
    if (sortBy === column) {
      return sortOrder === 'asc' ? ' 🔼' : ' 🔽'
    }
    return ''
  }

  if (isLoading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Memuat data stock item...</Typography>
      </Box>
    )
  }

  if (error) {
    return (
      <Card>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px" flexDirection="column">
          <i className='tabler-alert-circle text-error text-4xl mb-4' />
          <Typography variant="h6" color="error" gutterBottom>
            {error}
          </Typography>
          <Button 
            variant="contained" 
            onClick={() => router.push(`/${locale}/apps/barang/stok/list`)}
            sx={{ mt: 2 }}
          >
            Kembali ke Daftar Stock
          </Button>
        </Box>
      </Card>
    )
  }

  if (!stockItem) {
    return (
      <Card>
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px" flexDirection="column">
          <i className='tabler-package-off text-4xl mb-4' />
          <Typography variant="h6" gutterBottom>
            Data stock item tidak ditemukan
          </Typography>
          <Button 
            variant="contained" 
            onClick={() => router.push(`/${locale}/apps/barang/stok/list`)}
            sx={{ mt: 2 }}
          >
            Kembali ke Daftar Stock
          </Button>
        </Box>
      </Card>
    )
  }

  return (
    <Box>
      {/* Header dengan tombol kembali */}
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Button 
            startIcon={<i className='tabler-arrow-left' />}
            onClick={() => router.push(`/${locale}/apps/barang/stok/list`)}
            variant="tonal"
          >
            Kembali ke Daftar Stock
          </Button>
          <Typography variant="h4" sx={{ mt: 2 }}>
            Detail Stock Item
          </Typography>
          <Typography color="text.secondary">
            Kode: {stockItem.code}
          </Typography>
        </Box>
      </Box>

      <Grid container spacing={4}>
        {/* Informasi Stock Item */}
        <Grid item xs={12} md={4}>
          <Card>
            <CardHeader title="Informasi Stock Item" />
            <Divider />
            <Box p={4}>
              <Box mb={3}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Kode
                </Typography>
                <Typography variant="h6" fontWeight="600">
                  {stockItem.code}
                </Typography>
              </Box>

              <Box mb={3}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Jenis Barang
                </Typography>
                <Typography>
                  {stockItem.item_type ? `${stockItem.item_type.name} (${stockItem.item_type.code})` : 'Tidak ada'}
                </Typography>
              </Box>

              <Box mb={3}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Kadar
                </Typography>
                <Typography>
                  {stockItem.kadar ? `${stockItem.kadar.rate} (${stockItem.kadar.code})` : 'Tidak ada'}
                </Typography>
              </Box>

              <Box mb={3}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Berat (gram)
                </Typography>
                <Typography>
                  {stockItem.berat}
                </Typography>
              </Box>

              <Box mb={3}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Total Items
                </Typography>
                <Chip 
                  label={stockItem.total_items} 
                  color="primary" 
                  variant="outlined"
                />
              </Box>

              <Box mb={3}>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Total Quantity
                </Typography>
                <Chip 
                  label={stockItem.total_quantity} 
                  color="success" 
                  variant="outlined"
                />
              </Box>

              {stockItem.created_by && (
                <Box mb={3}>
                  <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                    Dibuat Oleh
                  </Typography>
                  <Typography>
                    {stockItem.created_by.name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {stockItem.created_by.email}
                  </Typography>
                </Box>
              )}

              <Box>
                <Typography variant="subtitle2" color="text.secondary" gutterBottom>
                  Tanggal Dibuat
                </Typography>
                <Typography>
                  {formatDate(stockItem.created_at)}
                </Typography>
              </Box>
            </Box>
          </Card>
        </Grid>

        {/* Daftar Items dengan Filter & Pagination */}
        <Grid item xs={12} md={8}>
          <Card>
            <CardHeader 
              title="Daftar Items" 
              subheader={`${pagination.totalCount} items ditemukan`}
            />
            <Divider />
            
            {/* Filter Section */}
            <Box p={4} sx={{ borderBottom: '1px solid', borderColor: 'divider' }}>
              <Grid container spacing={2} alignItems="center">
                <Grid item xs={12} md={4}>
                  <CustomTextField
                    fullWidth
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari barcode, model, note..."
                    onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  />
                </Grid>
                <Grid item xs={12} md={3}>
                  <CustomTextField
                    select
                    fullWidth
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    label="Filter Status"
                  >
                    {statusOptions.map(option => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </CustomTextField>
                </Grid>
                <Grid item xs={12} md={2}>
                  <CustomTextField
                    select
                    fullWidth
                    value={pagination.limit}
                    onChange={handleLimitChange}
                    label="Limit"
                  >
                    <MenuItem value={10}>10</MenuItem>
                    <MenuItem value={25}>25</MenuItem>
                    <MenuItem value={50}>50</MenuItem>
                    <MenuItem value={100}>100</MenuItem>
                  </CustomTextField>
                </Grid>
                <Grid item xs={12} md={3}>
                  <Box display="flex" gap={1}>
                    <Button 
                      variant="contained" 
                      onClick={handleSearch}
                      startIcon={<i className='tabler-search' />}
                    >
                      Cari
                    </Button>
                    <Button 
                      variant="tonal" 
                      onClick={handleResetFilter}
                      startIcon={<i className='tabler-rotate' />}
                    >
                      Reset
                    </Button>
                  </Box>
                </Grid>
              </Grid>
            </Box>

            {/* Table */}
            <Box className='overflow-x-auto'>
              <table className={tableStyles.table}>
                <thead>
                  <tr>
                    <th onClick={() => handleSort('barcode')} style={{ cursor: 'pointer' }}>
                      Barcode {renderSortIndicator('barcode')}
                    </th>
                    <th onClick={() => handleSort('stockItem.code')} style={{ cursor: 'pointer' }}>
                      Kode {renderSortIndicator('stockItem.code')}
                    </th>
                    <th onClick={() => handleSort('item_type.name')} style={{ cursor: 'pointer' }}>
                      Jenis {renderSortIndicator('item_type.name')}
                    </th>
                    <th onClick={() => handleSort('kadar.rate')} style={{ cursor: 'pointer' }}>
                      Kadar {renderSortIndicator('kadar.rate')}
                    </th>
                    <th onClick={() => handleSort('weight')} style={{ cursor: 'pointer' }}>
                      Berat {renderSortIndicator('weight')}
                    </th>
                    <th onClick={() => handleSort('model')} style={{ cursor: 'pointer' }}>
                      Model {renderSortIndicator('model')}
                    </th>
                    <th onClick={() => handleSort('quantity')} style={{ cursor: 'pointer' }}>
                      Quantity {renderSortIndicator('quantity')}
                    </th>
                    <th onClick={() => handleSort('price')} style={{ cursor: 'pointer' }}>
                      Harga {renderSortIndicator('price')}
                    </th>
                    <th onClick={() => handleSort('status')} style={{ cursor: 'pointer' }}>
                      Status {renderSortIndicator('status')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={9} className='text-center py-8'>
                        <Box display="flex" flexDirection="column" alignItems="center">
                          <i className='tabler-package-off text-3xl mb-2 text-textSecondary' />
                          <Typography color="text.secondary">
                            Tidak ada items ditemukan
                          </Typography>
                        </Box>
                      </td>
                    </tr>
                  ) : (
                    items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <Typography variant="body2">
                            {item.barcode || '-'}
                          </Typography>
                        </td>
                        <td>
                          <Typography fontWeight="600">
                            {item.code}
                          </Typography>
                        </td>
                        <td>{item.item_type?.name}</td>
                        <td>{item.kadar?.rate}</td>
                        <td>{item.berat}</td>
                        <td>{item.model || '-'}</td>
                        <td>
                          <Chip 
                            label={item.quantity} 
                            size="small"
                            color={item.quantity > 0 ? "success" : "default"}
                            variant="outlined"
                          />
                        </td>
                        <td>
                          <Typography fontWeight="600" color="primary">
                            {formatCurrency(item.price)}
                          </Typography>
                        </td>
                        <td>
                          <Chip 
                            label={getStatusLabel(item.status)} 
                            size="small"
                            color={getStatusColor(item.status)}
                            variant={getStatusVariant(item.status)}
                            sx={{ fontWeight: 600 }}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </Box>

            {/* Pagination */}
            <TablePagination
              component="div"
              count={pagination.totalCount}
              page={pagination.page - 1}
              onPageChange={handlePageChange}
              rowsPerPage={pagination.limit}
              onRowsPerPageChange={handleLimitChange}
              rowsPerPageOptions={[10, 25, 50, 100]}
              labelRowsPerPage="Baris per halaman:"
              labelDisplayedRows={({ from, to, count }) => 
                `${from}-${to} dari ${count} items`
              }
            />
          </Card>
        </Grid>
      </Grid>
    </Box>
  )
}