'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'
import {
  Box,
  Typography,
  Card,
  CardHeader,
  CardContent,
  Divider,
  CircularProgress,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Chip,
  Button,
  Stack,
  TableContainer,
  Paper
} from '@mui/material'
import StockOpnameDrawer from './StockOpnameDrawer'
import BarcodeCheckDrawer from './BarcodeCheckDrawer'

type StockOpnameDetail = {
  id: string
  systemQuantity: number
  systemWeight: number
  actualQuantity: number | null
  actualWeight: number | null
  variance: number | null
  notes?: string
  stockItem: {
    id: string
    code: string
    barcode: string
    item_type: { name: string }
    kadar: { code: string }
  }
  inputBy?: { id: string; name: string; email: string }
  inputAt?: string
}

type StockOpnameHistory = {
  id: string
  action: string
  notes?: string
  created_at: string
  performedBy: { name: string | null; email: string }
}

type StockOpnameResponse = {
  id: string
  code: string
  date: string
  status: string
  notes?: string
  createdBy: { name: string | null; email: string }
  approvedBy?: { name: string | null; email: string }
  approvedAt?: string
  totalQuantity: number
  totalWeight: number
  actualTotalQuantity: number
  actualTotalWeight: number
  details: StockOpnameDetail[]
  histories: StockOpnameHistory[]
}

const statusColor: Record<string, 'default' | 'success' | 'error' | 'warning' | 'info' | 'primary' | 'secondary'> = {
  draft: 'default',
  active: 'info',
  submitted: 'warning',
  completed: 'primary',
  approved: 'success',
  rejected: 'error',
  cancelled: 'secondary'
}

const StockOpnameView = ({ id }: { id: string }) => {
  const router = useRouter()
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const [data, setData] = useState<StockOpnameResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [inputModalOpen, setInputModalOpen] = useState(false)
  const [selectedDetailId, setSelectedDetailId] = useState<string>('')
  const [barcodeDrawerOpen, setBarcodeDrawerOpen] = useState(false)
  const [selectedStockItemId, setSelectedStockItemId] = useState<string>('')
  const [isActionLoading, setIsActionLoading] = useState<string | null>(null)

  const fetchData = async () => {
    if (!id) {
      setError('ID tidak valid')
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/apps/casandra/stock-opname/${id}`)
      
      if (!res.ok) {
        throw new Error(`Gagal memuat data: ${res.status}`)
      }
      
      const json = await res.json()
      if (json.success) {
        setData(json.data)
      } else {
        throw new Error(json.message || 'Gagal memuat data stock opname')
      }
    } catch (err) {
      console.error('Error fetching stock opname:', err)
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan saat memuat data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (id) fetchData()
  }, [id])

  const openInputModal = (detailId: string = '') => {
    setSelectedDetailId(detailId)
    setInputModalOpen(true)
  }

  const openBarcodeDrawer = (stockItemId: string, detailId: string) => {
    setSelectedDetailId(detailId)
    setSelectedStockItemId(stockItemId)
    setBarcodeDrawerOpen(true)
  }

  const handleCloseInputModal = () => {
    setInputModalOpen(false)
    setSelectedDetailId('')
    fetchData()
  }

  const handleCloseBarcodeDrawer = () => {
    setBarcodeDrawerOpen(false)
    setSelectedDetailId('')
    setSelectedStockItemId('')
    fetchData()
  }

  const getVarianceDisplay = (variance: number | null) => {
    if (variance === null || variance === undefined) return '-'
    return variance > 0 ? `+${variance}` : variance.toString()
  }

  const getVarianceColor = (variance: number | null) => {
    if (variance === null || variance === 0) return 'text.primary'
    return variance > 0 ? 'success.main' : 'error.main'
  }

  const handleAction = async (action: string, detailId?: string) => {
    if (!data) return
    
    setIsActionLoading(detailId || action)
    try {
      const res = await fetch(`/api/apps/casandra/stock-opname/${data.id}/${action}`, {
        method: 'POST',
        body: detailId ? JSON.stringify({ detailId }) : undefined
      })
      
      if (res.ok) {
        fetchData()
      }
    } catch (error) {
      console.error(`Error executing ${action}:`, error)
    } finally {
      setIsActionLoading(null)
    }
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Memuat data stock opname...</Typography>
      </Box>
    )
  }

  if (error) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography color="error" sx={{ mb: 2 }}>
          {error}
        </Typography>
        <Button variant="outlined" onClick={fetchData}>
          Coba Lagi
        </Button>
        <Button variant="outlined" sx={{ ml: 2 }} onClick={() => router.back()}>
          Kembali
        </Button>
      </Box>
    )
  }

  if (!data) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Typography sx={{ mb: 2 }}>Data tidak ditemukan</Typography>
        <Button variant="outlined" onClick={() => router.back()}>
          Kembali
        </Button>
      </Box>
    )
  }

  const canEdit = data.status === 'active'
  const hasVariance = (detail: StockOpnameDetail) => 
    detail.actualQuantity !== null && detail.actualQuantity !== detail.systemQuantity

  return (
    <Box sx={{ p: { xs: 2, sm: 3, md: 4 } }}>
      {/* Drawer Components */}
      <StockOpnameDrawer 
        open={inputModalOpen}
        detailId={selectedDetailId}
        opnameId={id}
        onClose={handleCloseInputModal}
      />

      <BarcodeCheckDrawer
        open={barcodeDrawerOpen}
        opnameId={id}
        detailId={selectedDetailId}
        stockItemId={selectedStockItemId}
        onClose={handleCloseBarcodeDrawer}
      />

      {/* Header Card */}
      <Card sx={{ mb: 3 }}>
        <CardHeader
          title={`Detail Stock Opname - ${data.code}`}
          action={
            canEdit && (
              <Button
                variant="contained"
                startIcon={<i className='tabler-plus' />}
                onClick={() => openInputModal()}
                disabled={!!isActionLoading}
                size="small"
              >
                Input Barang Baru
              </Button>
            )
          }
        />
        <CardContent>
          <Stack spacing={2}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
              <Box>
                <Typography variant="body2" color="text.secondary">Tanggal</Typography>
                <Typography variant="body1">
                  {new Date(data.date).toLocaleDateString('id-ID', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </Typography>
              </Box>
              <Box>
                <Typography variant="body2" color="text.secondary">Status</Typography>
                <Chip 
                  label={data.status.toUpperCase()} 
                  color={statusColor[data.status] || 'default'} 
                  size="small"
                />
              </Box>
            </Box>

            <Divider />

            <Box sx={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
              <Box>
                <Typography variant="body2" color="text.secondary">Dibuat Oleh</Typography>
                <Typography variant="body1">
                  {data.createdBy?.name || data.createdBy?.email || '-'}
                </Typography>
              </Box>
              
              {data.approvedBy && (
                <Box>
                  <Typography variant="body2" color="text.secondary">Disetujui Oleh</Typography>
                  <Typography variant="body1">
                    {data.approvedBy.name || data.approvedBy.email} 
                    {data.approvedAt && ` (${new Date(data.approvedAt).toLocaleString('id-ID')})`}
                  </Typography>
                </Box>
              )}
            </Box>

            {data.notes && (
              <Box>
                <Typography variant="body2" color="text.secondary">Catatan</Typography>
                <Typography variant="body1" sx={{ fontStyle: 'italic' }}>
                  {data.notes}
                </Typography>
              </Box>
            )}

            <Divider />

            {/* Summary Section */}
            <Box sx={{ 
              display: 'grid', 
              gridTemplateColumns: { 
                xs: '1fr 1fr', 
                sm: '1fr 1fr', 
                md: 'repeat(4, 1fr)' 
              }, 
              gap: 2 
            }}>
              <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
                <Typography variant="h6" color="primary.main">
                  {data.totalQuantity?.toLocaleString('id-ID')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Sistem Qty
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
                <Typography variant="h6" color="primary.main">
                  {data.totalWeight?.toLocaleString('id-ID')} g
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Sistem Berat
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
                <Typography variant="h6" color={data.actualTotalQuantity !== data.totalQuantity ? 'warning.main' : 'success.main'}>
                  {data.actualTotalQuantity?.toLocaleString('id-ID')}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Aktual Qty
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'background.default', borderRadius: 1 }}>
                <Typography variant="h6" color={data.actualTotalWeight !== data.totalWeight ? 'warning.main' : 'success.main'}>
                  {data.actualTotalWeight?.toLocaleString('id-ID')} g
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Aktual Berat
                </Typography>
              </Box>
            </Box>
          </Stack>
        </CardContent>
      </Card>

      {/* Details Table - Scrollable untuk mobile */}
      <Card sx={{ mb: 3 }}>
        <CardHeader title="Detail Barang" />
        <CardContent sx={{ p: 0 }}>
          <TableContainer 
            component={Paper} 
            sx={{ 
              maxHeight: { xs: '400px', md: 'none' },
              overflow: 'auto'
            }}
          >
            <Table stickyHeader sx={{ minWidth: 800 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ minWidth: 120 }}>Kode Barang</TableCell>
                  <TableCell sx={{ minWidth: 100 }}>Jenis</TableCell>
                  <TableCell sx={{ minWidth: 80 }}>Kadar</TableCell>
                  <TableCell align="right" sx={{ minWidth: 100 }}>Qty Sistem</TableCell>
                  <TableCell align="right" sx={{ minWidth: 100 }}>Qty Aktual</TableCell>
                  <TableCell align="right" sx={{ minWidth: 80 }}>Selisih</TableCell>
                  <TableCell sx={{ minWidth: 120 }}>Input By</TableCell>
                  <TableCell sx={{ minWidth: 140 }}>Input At</TableCell>
                  <TableCell align="center" sx={{ minWidth: 150 }}>Aksi</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {data.details.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} align="center" sx={{ py: 4 }}>
                      <Typography color="text.secondary">
                        Tidak ada detail barang
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  data.details.map((detail) => (
                    <TableRow key={detail.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight="medium">
                          {detail.stockItem.code}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {detail.stockItem.barcode}
                        </Typography>
                      </TableCell>
                      <TableCell>{detail.stockItem.item_type.name}</TableCell>
                      <TableCell>{detail.stockItem.kadar.code}</TableCell>
                      <TableCell align="right">{detail.systemQuantity?.toLocaleString('id-ID')}</TableCell>
                      <TableCell align="right">
                        {detail.actualQuantity?.toLocaleString('id-ID') || '-'}
                      </TableCell>
                      <TableCell align="right">
                        <Typography color={getVarianceColor(detail.variance)} fontWeight="medium">
                          {getVarianceDisplay(detail.variance)}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {detail.inputBy?.name || detail.inputBy?.email || '-'}
                      </TableCell>
                      <TableCell>
                        {detail.inputAt ? new Date(detail.inputAt).toLocaleString('id-ID') : '-'}
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" spacing={1} justifyContent="center" flexWrap="wrap">
                          {canEdit && (
                            <>
                              <Button 
                                variant="outlined" 
                                size="small"
                                onClick={() => openInputModal(detail.id)}
                                disabled={isActionLoading === detail.id}
                                sx={{ mb: 0.5 }}
                              >
                                {detail.actualQuantity ? 'Edit' : 'Input'}
                              </Button>
                              
                              {hasVariance(detail) && (
                                <Button
                                  variant="outlined"
                                  size="small"
                                  color="warning"
                                  onClick={() => openBarcodeDrawer(detail.stockItem.id, detail.id)}
                                  disabled={isActionLoading === detail.id}
                                  sx={{ mb: 0.5 }}
                                >
                                  Cek Barcode
                                </Button>
                              )}
                            </>
                          )}
                        </Stack>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      {/* History Timeline */}
      <Card>
        <CardHeader title="Riwayat Aktivitas" />
        <CardContent>
          {data.histories.length === 0 ? (
            <Typography color="text.secondary" align="center">
              Tidak ada riwayat aktivitas
            </Typography>
          ) : (
            <Box sx={{ maxHeight: { xs: '300px', md: 'none' }, overflow: 'auto' }}>
              <Stack spacing={2}>
                {data.histories.map((history) => (
                  <Box key={history.id} sx={{ p: 2, border: 1, borderColor: 'divider', borderRadius: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
                      <Typography variant="subtitle2" fontWeight="medium">
                        {history.action}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(history.created_at).toLocaleString('id-ID')}
                      </Typography>
                    </Box>
                    <Typography variant="body2">
                      Oleh: {history.performedBy.name || history.performedBy.email}
                    </Typography>
                    {history.notes && (
                      <Typography variant="body2" sx={{ mt: 1, fontStyle: 'italic' }}>
                        Catatan: {history.notes}
                      </Typography>
                    )}
                  </Box>
                ))}
              </Stack>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Back Button */}
      <Box sx={{ mt: 3, display: 'flex', justifyContent: 'flex-start' }}>
        <Button 
          variant="outlined" 
          onClick={() => router.back()}
          startIcon={<i className='tabler-arrow-left' />}
        >
          Kembali
        </Button>
      </Box>
    </Box>
  )
}

export default StockOpnameView
