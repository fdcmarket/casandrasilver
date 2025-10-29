'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import { Box, Button, Typography, Card, CircularProgress } from '@mui/material'

interface SaleItem {
  id: string
  quantity: number
  price: string
  cutting_fee: string
  subtotal: string
  item: {
    id: string
    barcode: string
    model: string | null
    image?: string | null
    stockItem: {
      code: string
      item_type: { code: string; name: string }
      kadar: { code: string; rate: number; price: string }
      berat: string
    }
  }
}

interface SaleData {
  id: string
  code: string
  date: string
  totalPrice: string
  discount: string
  created_at: string
  user: { id: string; name: string; email: string }
  customer: { id: string; name: string; phone: string; type: { id: string; name: string } }
  items: SaleItem[]
}

const LogoSVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="180" height="36" viewBox="0 0 480 96">
  <defs>
    <linearGradient id="g" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#b88746"/>
      <stop offset="1" stop-color="#cfa66b"/>
    </linearGradient>
  </defs>
  <g font-family="Helvetica, Arial, sans-serif" font-weight="700">
    <text x="8" y="38" font-size="34" fill="url(#g)">Casandra</text>
    <text x="12" y="64" font-size="14" fill="#666" font-weight="500">Silver &amp; Accessories</text>
  </g>
</svg>
`

export default function PrintSalePage({ id }: { id: string }) {
  const params = useParams()
  const [saleData, setSaleData] = useState<SaleData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const saleId = id || params?.id

  useEffect(() => {
    const fetchSaleData = async () => {
      try {
        const res = await fetch(`/api/apps/casandra/sale/${saleId}`)
        const result = await res.json()
        if (result.success) setSaleData(result.data)
        else alert('Gagal memuat data')
      } catch (err) {
        console.error(err)
        alert('Error memuat data')
      } finally {
        setIsLoading(false)
      }
    }
    if (saleId) fetchSaleData()
  }, [saleId])

  const formatCurrency = (num: string | number) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(Number(num))

  const formatDate = (str: string) => {
    const d = new Date(str)
    const bulan = [
      'Januari','Februari','Maret','April','Mei','Juni',
      'Juli','Agustus','September','Oktober','November','Desember'
    ]
    return `${d.getDate()} ${bulan[d.getMonth()]} ${d.getFullYear()}`
  }

  const buildPrintHTML = (data: SaleData) => {
    const css = `
    <style>
      @page { size: A5 landscape; margin: 0; }
      body {
        margin: 0;
        padding: 0;
        font-family: Helvetica, Arial, sans-serif;
        font-size: 10px;
        color: #111;
      }
      .nota {
        width: 210mm;
        height: 148mm;
        box-sizing: border-box;
        padding: 10mm;
        background: white;
        position: relative;
      }
      .header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        background: linear-gradient(to right, #e36c0a, #f3b260);
        color: #fff;
        padding: 4mm 6mm;
        border-radius: 4px 4px 0 0;
      }
      .logo {
        font-size: 20px;
        font-weight: bold;
        letter-spacing: 1px;
      }
      .logo small {
        display: block;
        font-size: 10px;
        font-weight: normal;
        margin-top: 1mm;
      }
      .address {
        font-size: 9px;
        margin-top: 2mm;
      }
      .customer-box {
        background: #fff;
        color: #000;
        border: 0.4mm solid #ccc;
        border-radius: 2mm;
        padding: 2mm 3mm;
        width: 70mm;
      }
      .customer-box .title {
        font-weight: bold;
        font-size: 9px;
        margin-bottom: 2mm;
      }
      .content {
        border: 0.4mm solid #ccc;
        border-top: none;
        padding: 5mm;
        height: 88mm;
        box-sizing: border-box;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 9px;
      }
      td, th {
        padding: 2mm;
        border: 0.4mm solid #ddd;
      }
      th {
        text-align: left;
        background: #f8f8f8;
      }
      .terbilang {
        margin-top: 4mm;
        font-style: italic;
        font-size: 9px;
      }
      .footer {
        position: absolute;
        bottom: 5mm;
        left: 10mm;
        right: 10mm;
        font-size: 8px;
        color: #444;
      }
    </style>
    `
  
    const itemsRows = data.items.map(it => `
      <tr>
        <td>${it.item.stockItem.code}</td>
        <td>${it.item.stockItem.item_type.name}</td>
        <td>${it.item.stockItem.kadar.code}</td>
        <td>${it.item.stockItem.berat} gr</td>
        <td>${formatCurrency(it.price)}</td>
        <td>${formatCurrency(it.cutting_fee)}</td>
        <td>${formatCurrency(it.subtotal)}</td>
      </tr>
    `).join('')
  
    const total = data.items.reduce((sum, i) => sum + Number(i.subtotal), 0)
  
    return `
    <!doctype html>
    <html>
    <head>${css}</head>
    <body>
      <div class="nota">
        <div class="header">
          <div>
            <div class="logo">Casandra<br/><small>Silver & Accessories</small></div>
            <div class="address">Jl. Pramuka Ruko IBC No. 6B Garut</div>
          </div>
          <div class="customer-box">
            <div class="title">Garut, ${formatDate(data.date)}</div>
            Kepada Yth.<br/><strong>${data.customer.name}</strong><br/>
            Telp: ${data.customer.phone || '-'}
          </div>
        </div>
  
        <div class="content">
          <table>
            <tr>
              <th>Kode</th>
              <th>Jenis</th>
              <th>Kadar</th>
              <th>Berat</th>
              <th>Harga</th>
              <th>Ongkos</th>
              <th>Jumlah</th>
            </tr>
            ${itemsRows}
            <tr>
              <td colspan="6" style="text-align:right;font-weight:bold;">Total</td>
              <td>${formatCurrency(total)}</td>
            </tr>
          </table>
  
          <div class="terbilang">Terbilang: .......................................................</div>
        </div>
  
        <div class="footer">
          <strong>PERHATIAN:</strong> Faktur/surat ini harus dibawa bila barang tersebut hendak dijual kembali.
          Kami tidak menerima barang yang tidak bersurat.
        </div>
      </div>
    </body>
    </html>
    `
  }
  

  const handlePrint = () => {
    if (!saleData) return
    const html = buildPrintHTML(saleData)
    const w = window.open('', '_blank')
    w?.document.write(html)
    w?.document.close()
    setTimeout(() => w?.print(), 500)
  }

  if (isLoading)
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
        <CircularProgress />
      </Box>
    )

  if (!saleData)
    return (
      <Box p={4}>
        <Typography>Data tidak ditemukan</Typography>
      </Box>
    )

  return (
    <Box p={4}>
      <Card sx={{ p: 3, mb: 3 }}>
        <Typography variant="h5" fontWeight="bold" gutterBottom>
          Cetak Faktur Penjualan
        </Typography>
        <Typography variant="body2" mb={2}>
          Nomor Transaksi: {saleData.code} — Customer: {saleData.customer.name}
        </Typography>
        <Button variant="contained" onClick={handlePrint}>
          Cetak Semua Item ({saleData.items.length})
        </Button>
      </Card>
    </Box>
  )
}
