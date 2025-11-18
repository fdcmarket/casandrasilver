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
  discount_item: string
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
  customer: { id: string; name: string; phone: string; type: { id: string; name: string } } | null
  items: SaleItem[]
}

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

  const numberToTerbilang = (num: number): string => {
    const bilangan = ['', 'Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh', 'Sebelas']
    let terbilang = ''

    if (num < 12) {
      terbilang = bilangan[num]
    } else if (num < 20) {
      terbilang = numberToTerbilang(num - 10) + ' Belas'
    } else if (num < 100) {
      terbilang = numberToTerbilang(Math.floor(num / 10)) + ' Puluh ' + numberToTerbilang(num % 10)
    } else if (num < 200) {
      terbilang = 'Seratus ' + numberToTerbilang(num - 100)
    } else if (num < 1000) {
      terbilang = numberToTerbilang(Math.floor(num / 100)) + ' Ratus ' + numberToTerbilang(num % 100)
    } else if (num < 2000) {
      terbilang = 'Seribu ' + numberToTerbilang(num - 1000)
    } else if (num < 1000000) {
      terbilang = numberToTerbilang(Math.floor(num / 1000)) + ' Ribu ' + numberToTerbilang(num % 1000)
    } else if (num < 1000000000) {
      terbilang = numberToTerbilang(Math.floor(num / 1000000)) + ' Juta ' + numberToTerbilang(num % 1000000)
    }

    return terbilang.replace(/\s+/g, ' ').trim()
  }

  const buildSingleItemHTML = (data: SaleData, item: SaleItem, itemIndex: number) => {
    const css = `
    <style>
      @page { 
        size: B5;
        margin: 15mm;
      }
      body {
        margin: 0;
        padding: 0;
        font-family: 'Arial', sans-serif;
        font-size: 12px;
        color: #000;
        background: white;
        line-height: 1.4;
      }
      .nota-container {
        max-width: 170mm;
        margin: 0 auto;
        padding: 10mm;
        border: 2px solid #333;
        position: relative;
        page-break-after: always;
      }
      .header {
        text-align: center;
        margin-bottom: 8mm;
        padding-bottom: 4mm;
        border-bottom: 2px solid #b88746;
      }
      .store-name {
        font-weight: bold;
        font-size: 24px;
        color: #b88746;
        margin-bottom: 2mm;
        letter-spacing: 2px;
      }
      .address {
        font-size: 11px;
        color: #666;
        margin-bottom: 1mm;
      }
      .contact {
        font-size: 11px;
        color: #666;
      }
      .nota-info {
        display: flex;
        justify-content: space-between;
        margin-bottom: 6mm;
        font-size: 11px;
        background: #f8f8f8;
        padding: 3mm;
        border-radius: 4px;
      }
      .customer-info {
        margin-bottom: 6mm;
        font-size: 11px;
        background: #f0f8ff;
        padding: 3mm;
        border-radius: 4px;
        border-left: 4px solid #b88746;
      }
      .customer-name {
        font-weight: bold;
        font-size: 14px;
        color: #333;
        margin-bottom: 1mm;
      }
      .no-customer-info {
        margin-bottom: 6mm;
        font-size: 11px;
        background: #fff3cd;
        padding: 3mm;
        border-radius: 4px;
        border-left: 4px solid #ffc107;
        color: #856404;
      }
      .section-title {
        font-weight: bold;
        font-size: 14px;
        color: #b88746;
        margin-bottom: 3mm;
        padding-bottom: 1mm;
        border-bottom: 1px solid #ddd;
      }
      .item-container {
        margin-bottom: 6mm;
      }
      .item-card {
        border: 1px solid #ddd;
        border-radius: 4px;
        padding: 3mm;
        margin-bottom: 3mm;
        background: #fafafa;
        display: flex;
        gap: 4mm;
      }
      .item-image {
        width: 40mm;
        height: 40mm;
        border: 1px solid #ddd;
        border-radius: 4px;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #fff;
        flex-shrink: 0;
      }
      .item-image img {
        max-width: 100%;
        max-height: 100%;
        object-fit: contain;
      }
      .item-details {
        flex: 1;
      }
      .item-row {
        display: flex;
        margin-bottom: 1mm;
      }
      .item-label {
        width: 25mm;
        font-weight: bold;
        color: #666;
      }
      .item-value {
        flex: 1;
      }
      .divider {
        border-top: 1px solid #ccc;
        margin: 4mm 0;
      }
      .summary-section {
        background: #f8f8f8;
        padding: 4mm;
        border-radius: 4px;
        margin-bottom: 6mm;
      }
      .summary-row {
        display: flex;
        justify-content: space-between;
        margin-bottom: 2mm;
        padding: 1mm 0;
      }
      .total-row {
        font-weight: bold;
        font-size: 14px;
        border-top: 2px solid #b88746;
        padding-top: 2mm;
        margin-top: 2mm;
      }
      .terbilang {
        font-size: 11px;
        margin-bottom: 6mm;
        padding: 3mm;
        background: #fff8e1;
        border-radius: 4px;
        border-left: 4px solid #ffc107;
      }
      .note {
        font-size: 10px;
        color: #666;
        margin-bottom: 4mm;
        padding: 3mm;
        background: #f5f5f5;
        border-radius: 4px;
        text-align: justify;
      }
      .signature {
        text-align: right;
        margin-top: 8mm;
        padding-top: 4mm;
        border-top: 1px solid #ccc;
      }
      .signature-name {
        font-weight: bold;
        font-size: 14px;
        color: #b88746;
        margin-top: 2mm;
      }
      .footer {
        text-align: center;
        font-size: 10px;
        color: #888;
        margin-top: 6mm;
        padding-top: 3mm;
        border-top: 1px solid #eee;
      }
      .barcode {
        text-align: center;
        margin: 3mm 0;
        font-family: 'Libre Barcode 39', monospace;
        font-size: 24px;
      }
      .print-date {
        text-align: right;
        font-size: 10px;
        color: #888;
        margin-bottom: 2mm;
      }
      .no-image {
        width: 100%;
        height: 100%;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #f5f5f5;
        color: #999;
        font-size: 10px;
        text-align: center;
        padding: 2mm;
      }
      .item-number {
        position: absolute;
        top: 10mm;
        right: 10mm;
        background: #b88746;
        color: white;
        padding: 2mm 4mm;
        border-radius: 4px;
        font-weight: bold;
        font-size: 12px;
      }
      @media print {
        body {
          margin: 0;
          padding: 0;
        }
        .nota-container {
          border: none;
          padding: 0;
        }
        .item-card {
          break-inside: avoid;
        }
      }
    </style>
    `
  
    const getImageUrl = (imagePath: string | null) => {
      if (!imagePath) return null
      if (imagePath.startsWith('http')) return imagePath
      return `${window.location.origin}${imagePath}`
    }

    const imageUrl = getImageUrl(item.item.image)
    
    // Hitung subtotal untuk item ini saja
    const berat = Number(item.item.stockItem.berat)
    const hargaPerGram = Number(item.price)
    const ongkos = Number(item.cutting_fee)
    const diskon = Number(item.discount_item || 0)
    const subtotalSebelumDiskon = (hargaPerGram * berat * item.quantity) + (ongkos * item.quantity)
    const subtotalSetelahDiskon = subtotalSebelumDiskon - diskon

    // Customer info section
    const customerInfoHTML = data.customer ? `
      <div class="customer-info">
        <div><strong>KEPADA:</strong></div>
        <div class="customer-name">${data.customer.name}</div>
        <div>Telp: ${data.customer.phone || '-'}</div>
        ${data.customer.type ? `<div>Tipe: ${data.customer.type.name}</div>` : ''}
      </div>
    ` : `
      <div class="no-customer-info">
        <div><strong>KEPADA:</strong></div>
        <div>UMUM (Tidak ada data customer)</div>
      </div>
    `

    const itemDetails = `
      <div class="item-card">
        <div class="item-image">
          ${imageUrl ? 
            `<img src="${imageUrl}" alt="${item.item.stockItem.item_type.name}" onerror="this.style.display='none'; this.parentElement.innerHTML='<div class=\\'no-image\\'>Gambar<br>Tidak Tersedia</div>';" />` : 
            `<div class="no-image">Gambar<br>Tidak Tersedia</div>`
          }
        </div>
        <div class="item-details">
          <div class="item-row">
            <div class="item-label">Nama Barang</div>
            <div class="item-value">: ${item.item.stockItem.item_type.name}</div>
          </div>
          <div class="item-row">
            <div class="item-label">Jenis</div>
            <div class="item-value">: ${item.item.stockItem.item_type.name}</div>
          </div>
          <div class="item-row">
            <div class="item-label">Berat</div>
            <div class="item-value">: ${berat} gram</div>
          </div>
          <div class="item-row">
            <div class="item-label">Harga</div>
            <div class="item-value">: ${formatCurrency(hargaPerGram)}/gram</div>
          </div>
          <div class="item-row">
            <div class="item-label">Ongkos</div>
            <div class="item-value">: ${formatCurrency(ongkos)}</div>
          </div>
          <div class="item-row">
            <div class="item-label">Kode</div>
            <div class="item-value">: ${item.item.stockItem.code}</div>
          </div>
          ${diskon > 0 ? `
          <div class="item-row">
            <div class="item-label">Diskon</div>
            <div class="item-value">: - ${formatCurrency(diskon)}</div>
          </div>
          ` : ''}
        </div>
      </div>
    `

    return `
    <!doctype html>
    <html>
    <head>
      ${css}
      <link href="https://fonts.googleapis.com/css2?family=Libre+Barcode+39&display=swap" rel="stylesheet">
    </head>
    <body>
      <div class="print-date">Dicetak: ${new Date().toLocaleDateString('id-ID')}</div>
      
      <div class="nota-container">
        <div class="item-number">Item ${itemIndex + 1} dari ${data.items.length}</div>
        
        <div class="header">
          <div class="store-name">CASANDRA</div>
          <div class="address">Jl. Pramuka Komp. Ruko IBC C3</div>
          <div class="contact">087839394700 | @casandrasilver</div>
        </div>

        <div class="nota-info">
          <div><strong>NOTA NO.</strong> : ${data.code}</div>
          <div><strong>TANGGAL</strong> : ${formatDate(data.date)}</div>
        </div>

        ${customerInfoHTML}

        <div class="section-title">DATA BARANG</div>

        <div class="item-container">
          ${itemDetails}
        </div>

        <div class="divider"></div>

        <div class="summary-section">
          <div class="summary-row">
            <span>Berat:</span>
            <span>${berat} gram</span>
          </div>
          <div class="summary-row">
            <span>Harga:</span>
            <span>${formatCurrency(hargaPerGram * berat)}</span>
          </div>
          <div class="summary-row">
            <span>Ongkos:</span>
            <span>${formatCurrency(ongkos)}</span>
          </div>
          ${diskon > 0 ? `
          <div class="summary-row">
            <span>Diskon:</span>
            <span>- ${formatCurrency(diskon)}</span>
          </div>
          ` : ''}
          <div class="summary-row total-row">
            <span>SUBTOTAL:</span>
            <span>${formatCurrency(subtotalSetelahDiskon)}</span>
          </div>
        </div>

        <div class="terbilang">
          <strong>Terbilang:</strong><br/>
          "${numberToTerbilang(Math.floor(subtotalSetelahDiskon))} Rupiah"
        </div>

        <div class="note">
          <strong>PERHATIAN:</strong> Barang yang sudah dibeli sudah diperiksa bersama, jika barang dijual kembali wajib disertakan dengan nota ini.
        </div>

        <div class="signature">
          Hormat kami,<br/>
          <div class="signature-name">Casandra</div>
        </div>

        <div class="footer">
          <div class="barcode">*${data.code}-${itemIndex + 1}*</div>
          Terima kasih atas kepercayaan Anda
        </div>
      </div>
    </body>
    </html>
    `
  }

  const buildAllItemsHTML = (data: SaleData) => {
    let allHTML = ''
    
    data.items.forEach((item, index) => {
      allHTML += buildSingleItemHTML(data, item, index)
    })
    
    return allHTML
  }

  const handlePrintAllItems = () => {
    if (!saleData) return
    const html = buildAllItemsHTML(saleData)
    const w = window.open('', '_blank', 'width=800,height=600')
    w?.document.write(html)
    w?.document.close()
    
    // Auto print setelah semua gambar load
    setTimeout(() => {
      w?.print()
    }, 2000)
  }

  const handlePrintSingleItem = (itemIndex: number) => {
    if (!saleData) return
    const html = buildSingleItemHTML(saleData, saleData.items[itemIndex], itemIndex)
    const w = window.open('', '_blank', 'width=800,height=600')
    w?.document.write(html)
    w?.document.close()
    
    setTimeout(() => {
      w?.print()
    }, 2000)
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
          Cetak Nota Penjualan
        </Typography>
        <Typography variant="body2" mb={2}>
          Nomor Nota: <strong>{saleData.code}</strong> — 
          Customer: <strong>{saleData.customer ? saleData.customer.name : 'UMUM'}</strong>
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mb: 2 }}>
          <Button variant="contained" onClick={handlePrintAllItems}>
            Cetak Semua Item ({saleData.items.length})
          </Button>
        </Box>

        <Typography variant="h6" gutterBottom>
          Cetak Per Item:
        </Typography>
        
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          {saleData.items.map((item, index) => (
            <Button 
              key={item.id}
              variant="outlined" 
              size="small"
              onClick={() => handlePrintSingleItem(index)}
            >
              Item {index + 1}
            </Button>
          ))}
        </Box>
      </Card>
    </Box>
  )
}