'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { 
  Card, 
  CardHeader, 
  CircularProgress, 
  Typography, 
  Button, 
  Divider,
  Box,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TableContainer,
  Paper
} from '@mui/material'
import QRCode from 'react-qr-code'

type StockInboundDetail = {
  id: string
  stockInboundId: string
  stockItemId: string
  note: string | null
  model: string | null
  imageUrl: string | null
  barcode: string | null
  status: string
  weight: string
  quantity: number
  price: string
  fee: string
  created_at: string
  stockItem: {
    id: string
    code: string
    name?: string // ✅ Tambahkan ini
    item_type_id: string
    kadar_id: string
    image_path_url: string | null
    berat: string
    created_by_id: string
    created_at: string
    updated_at: string | null
    deleted_at: string | null
  }
}

type StockInboundData = {
  id: string
  code: string
  date: string
  itemInputTypeId: string
  description: string
  createdById: string
  supplierId: string | null
  created_at: string
  updated_at: string | null
  deleted_at: string | null
  supplier: {
    id: string
    name: string
    // ... other supplier fields
  } | null
  itemInputType: {
    id: string
    code: string
    name: string
    description: string
    fee: string
    price: string
    created_at: string
    updated_at: string
    deleted_at: string | null
  }
  createdBy: {
    id: string
    name: string
    email: string
    // ... other user fields
  }
  details: StockInboundDetail[]
}

export default function StockInboundDetail({ id }: { id: string }) {
  const router = useRouter()
  const [data, setData] = useState<StockInboundData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const res = await fetch(`/api/apps/casandra/stock-inbound/${id}/detail`)
        const json = await res.json()
        if (json.success) {
          setData(json.data)
          console.log('Detail data:', json.data) // Untuk debugging
        }
      } catch (err) {
        console.error('Error fetching detail:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchDetail()
  }, [id])

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" height={200}>
        <CircularProgress />
      </Box>
    )
  }

  if (!data) {
    return (
      <Card>
        <Box p={3}>
          <Typography>Data tidak ditemukan</Typography>
        </Box>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader 
        title={`Detail Stok Masuk - ${data.code}`} 
        action={
          <Button 
            variant="contained" 
            onClick={() => router.push(`/apps/casandra/stok/stok-masuk//print/${id}`)}
          >
            Print Semua
          </Button>
        }
      />
      
      <Box p={3}>
        {/* Informasi Header */}
        <Box display="grid" gridTemplateColumns="1fr 1fr" gap={3} mb={4}>
          <Box>
            <Typography variant="subtitle2" color="textSecondary">Tanggal</Typography>
            <Typography variant="body1">
              {new Date(data.date).toLocaleDateString('id-ID')}
            </Typography>
          </Box>
          
          <Box>
            <Typography variant="subtitle2" color="textSecondary">Jenis Input</Typography>
            <Typography variant="body1">
              {data.itemInputType?.code} - {data.itemInputType?.name}
            </Typography>
          </Box>
          
          <Box>
            <Typography variant="subtitle2" color="textSecondary">Supplier</Typography>
            <Typography variant="body1">
              {data.supplier?.name || '-'}
            </Typography>
          </Box>
          
          <Box>
            <Typography variant="subtitle2" color="textSecondary">Dibuat Oleh</Typography>
            <Typography variant="body1">
              {data.createdBy?.name}
            </Typography>
          </Box>
          
          <Box gridColumn="span 2">
            <Typography variant="subtitle2" color="textSecondary">Keterangan</Typography>
            <Typography variant="body1">
              {data.description || '-'}
            </Typography>
          </Box>
        </Box>

        <Divider />

        {/* Daftar Barang */}
        <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
          Daftar Barang ({data.details.length} item)
        </Typography>

        <TableContainer component={Paper} variant="outlined">
          <Table>
            <TableHead>
              <TableRow>
                <TableCell><b>No</b></TableCell>
                <TableCell><b>Kode Barang</b></TableCell>
                <TableCell><b>Nama Barang</b></TableCell>
                <TableCell><b>Model</b></TableCell>
                <TableCell><b>Berat (gram)</b></TableCell>
                <TableCell><b>QR Code</b></TableCell>
                <TableCell><b>Harga</b></TableCell>
                <TableCell><b>Ongkos</b></TableCell>
                <TableCell><b>Aksi</b></TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {data.details.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell>{index + 1}</TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight="medium">
                      {item.stockItem?.code}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {item.stockItem?.name || `Barang ${item.stockItem?.code}`}
                  </TableCell>
                  <TableCell>{item.model || '-'}</TableCell>
                  <TableCell>{item.weight}</TableCell>
                  <TableCell>
                    {item.barcode ? (
                      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <QRCode
                          value={item.barcode}
                          size={64}
                          style={{ height: "auto", maxWidth: "100%", width: "100%" }}
                        />
                        <Typography variant="caption" sx={{ mt: 0.5 }}>
                          {item.barcode}
                        </Typography>
                      </Box>
                    ) : (
                      '-'
                    )}
                  </TableCell>
                  <TableCell>
                    {new Intl.NumberFormat('id-ID', {
                      style: 'currency',
                      currency: 'IDR'
                    }).format(Number(item.price))}
                  </TableCell>
                  <TableCell>
                    {new Intl.NumberFormat('id-ID', {
                      style: 'currency',
                      currency: 'IDR'
                    }).format(Number(item.fee))}
                  </TableCell>
                  <TableCell>
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => router.push(`/apps/casandra/stok/stok-masuk/print/${id}?detailId=${item.id}`)}
                    >
                      Print
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        {/* Summary */}
        <Box sx={{ mt: 3, p: 2, backgroundColor: 'grey.50', borderRadius: 1 }}>
          <Typography variant="subtitle1" gutterBottom>
            Ringkasan:
          </Typography>
          <Typography variant="body2">
            • Total Item: <b>{data.details.length}</b> barang
          </Typography>
          <Typography variant="body2">
            • Kode Barang Unik: <b>{new Set(data.details.map(item => item.stockItem?.code)).size}</b> jenis
          </Typography>
          <Typography variant="body2">
            • Total QR Code: <b>{data.details.filter(item => item.barcode).length}</b> QR code
          </Typography>
        </Box>
      </Box>
    </Card>
  )
}
