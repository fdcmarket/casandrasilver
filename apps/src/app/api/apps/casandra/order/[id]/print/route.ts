// src/app/api/apps/casandra/order/[id]/print/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { searchParams } = new URL(request.url)
    const printType = searchParams.get('type') // 'order' atau 'pelunasan'
    
    const { id } = params
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        customer: {
          select: {
            name: true,
            phone: true,
            no_member: true
          }
        },
        createdBy: {
          select: {
            name: true
          }
        },
        sale: {
          include: {
            saleItems: {
              include: {
                items: {
                  include: {
                    stockItem: {
                      include: {
                        item_type: true,
                        kadar: true
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    })

    if (!order) {
      return NextResponse.json({ success: false, error: 'Order not found' }, { status: 404 })
    }

    const isPelunasanPrint = printType === 'pelunasan'
    const sisaPembayaran = Number(order.totalAmount) - Number(order.dpAmount)

    const html = `
      <!doctype html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <title>${isPelunasanPrint ? 'Pelunasan' : 'Order'} ${order.code}</title>
        <style>
          * { 
            margin: 0; 
            padding: 0; 
            box-sizing: border-box; 
            font-family: 'Courier New', Courier, monospace; 
          }
          body { 
            font-size: 10px; 
            line-height: 1.2;
            padding: 5px;
            width: 58mm;
            max-width: 58mm;
          }
          .center { text-align: center; }
          .left { text-align: left; }
          .right { text-align: right; }
          .bold { font-weight: bold; }
          .line { 
            border-top: 1px dashed #000; 
            margin: 3px 0; 
          }
          .double-line { 
            border-top: 2px solid #000; 
            margin: 3px 0; 
          }
          .item { 
            display: flex; 
            justify-content: space-between; 
            margin: 1px 0;
          }
          .item-label { 
            flex: 1; 
          }
          .item-value { 
            text-align: right; 
          }
          .header { 
            margin-bottom: 3px; 
          }
          .footer { 
            margin-top: 3px; 
          }
          .status {
            padding: 2px 5px;
            border-radius: 2px;
            font-size: 9px;
            margin-left: 5px;
          }
          .status-antrian { background: #fff3cd; color: #856404; }
          .status-lunas { background: #d1edff; color: #004085; }
          .status-batal { background: #f8d7da; color: #721c24; }
          .highlight {
            background: #ffffcc;
            padding: 3px;
            border-radius: 2px;
          }
          @media print {
            body { 
              margin: 0;
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        <!-- Header -->
        <div class="header center">
          <div class="bold">TOKO PERHIASAN</div>
          <div>${isPelunasanPrint ? 'BUKTI PELUNASAN' : 'NOTA ORDER'}</div>
        </div>

        <div class="line"></div>

        <!-- Order Info -->
        <div class="item">
          <div class="item-label">Kode Order:</div>
          <div class="item-value bold">${order.code}</div>
        </div>
        <div class="item">
          <div class="item-label">Tanggal:</div>
          <div class="item-value">${new Date(order.date).toLocaleDateString('id-ID')}</div>
        </div>
        <div class="item">
          <div class="item-label">Waktu:</div>
          <div class="item-value">${new Date(order.date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</div>
        </div>

        ${isPelunasanPrint ? `
        <div class="item">
          <div class="item-label">Tgl. Pelunasan:</div>
          <div class="item-value bold">${new Date().toLocaleDateString('id-ID')}</div>
        </div>
        ` : ''}

        <div class="line"></div>

        <!-- Customer Info -->
        <div class="item">
          <div class="item-label">Pelanggan:</div>
          <div class="item-value">${order.customer.name}</div>
        </div>
        <div class="item">
          <div class="item-label">Telepon:</div>
          <div class="item-value">${order.customer.phone}</div>
        </div>
        ${order.customer.no_member ? `
        <div class="item">
          <div class="item-label">No. Member:</div>
          <div class="item-value">${order.customer.no_member}</div>
        </div>
        ` : ''}

        <div class="line"></div>

        <!-- Order Details -->
        <div class="item">
          <div class="item-label">Status:</div>
          <div class="item-value">
            <span class="status status-${order.status}">
              ${order.status === 'antrian' ? 'ANTRIAN' : 
                order.status === 'lunas' ? 'LUNAS' : 'BATAL'}
            </span>
          </div>
        </div>

        <!-- Payment Info -->
        ${!isPelunasanPrint ? `
        <div class="item">
          <div class="item-label">DP:</div>
          <div class="item-value">Rp ${Number(order.dpAmount).toLocaleString('id-ID')}</div>
        </div>
        <div class="item">
          <div class="item-label">Total:</div>
          <div class="item-value">Rp ${Number(order.totalAmount).toLocaleString('id-ID')}</div>
        </div>
        <div class="item bold">
          <div class="item-label">Sisa:</div>
          <div class="item-value">Rp ${sisaPembayaran.toLocaleString('id-ID')}</div>
        </div>
        ` : ''}

        ${isPelunasanPrint ? `
        <div class="double-line"></div>
        <div class="center bold">RINCIAN PELUNASAN</div>
        <div class="line"></div>
        
        <div class="item">
          <div class="item-label">Total Order:</div>
          <div class="item-value">Rp ${Number(order.totalAmount).toLocaleString('id-ID')}</div>
        </div>
        <div class="item">
          <div class="item-label">DP Dibayar:</div>
          <div class="item-value">Rp ${Number(order.dpAmount).toLocaleString('id-ID')}</div>
        </div>
        <div class="item bold">
          <div class="item-label">Sisa Sebelumnya:</div>
          <div class="item-value">Rp ${sisaPembayaran.toLocaleString('id-ID')}</div>
        </div>
        
        <div class="double-line"></div>
        
        <div class="item highlight bold">
          <div class="item-label">PELUNASAN:</div>
          <div class="item-value">Rp ${sisaPembayaran.toLocaleString('id-ID')}</div>
        </div>
        
        <div class="double-line"></div>
        
        <div class="item bold">
          <div class="item-label">STATUS:</div>
          <div class="item-value">LUNAS</div>
        </div>
        ` : ''}

        ${order.paymentDate && !isPelunasanPrint ? `
        <div class="item">
          <div class="item-label">Tgl. Bayar:</div>
          <div class="item-value">${new Date(order.paymentDate).toLocaleDateString('id-ID')}</div>
        </div>
        ` : ''}

        ${order.description ? `
        <div class="line"></div>
        <div class="item">
          <div class="item-label">Keterangan:</div>
        </div>
        <div style="margin-bottom: 3px;">${order.description}</div>
        ` : ''}

        <!-- Sale Items if exists -->
        ${order.sale && !isPelunasanPrint ? `
        <div class="double-line"></div>
        <div class="center bold">DETAIL BARANG</div>
        <div class="line"></div>
        ${order.sale.saleItems.map((saleItem, index) => `
          <div style="margin: 2px 0;">
            <div class="bold">Item ${index + 1}:</div>
            ${saleItem.items.stockItem ? `
            <div class="item">
              <div class="item-label">Jenis:</div>
              <div class="item-value">${saleItem.items.stockItem.item_type.name}</div>
            </div>
            <div class="item">
              <div class="item-label">Kadar:</div>
              <div class="item-value">${saleItem.items.stockItem.kadar.code}</div>
            </div>
            <div class="item">
              <div class="item-label">Berat:</div>
              <div class="item-value">${Number(saleItem.items.stockItem.berat).toLocaleString('id-ID')}g</div>
            </div>
            ` : ''}
            <div class="item">
              <div class="item-label">Qty:</div>
              <div class="item-value">${saleItem.quantity}</div>
            </div>
            <div class="item">
              <div class="item-label">Harga:</div>
              <div class="item-value">Rp ${Number(saleItem.price).toLocaleString('id-ID')}</div>
            </div>
            ${saleItem.cutting_fee > 0 ? `
            <div class="item">
              <div class="item-label">Biaya Potong:</div>
              <div class="item-value">Rp ${Number(saleItem.cutting_fee).toLocaleString('id-ID')}</div>
            </div>
            ` : ''}
            <div class="item bold">
              <div class="item-label">Subtotal:</div>
              <div class="item-value">Rp ${Number(saleItem.subtotal).toLocaleString('id-ID')}</div>
            </div>
          </div>
          ${index < order.sale.saleItems.length - 1 ? '<div class="line"></div>' : ''}
        `).join('')}
        ` : ''}

        ${!isPelunasanPrint ? `
        <div class="double-line"></div>
        <div class="item bold">
          <div class="item-label">TOTAL ORDER:</div>
          <div class="item-value">Rp ${Number(order.totalAmount).toLocaleString('id-ID')}</div>
        </div>
        <div class="item">
          <div class="item-label">DP DIBayar:</div>
          <div class="item-value">Rp ${Number(order.dpAmount).toLocaleString('id-ID')}</div>
        </div>
        <div class="item bold">
          <div class="item-label">SISA HARUS DIBAYAR:</div>
          <div class="item-value">Rp ${sisaPembayaran.toLocaleString('id-ID')}</div>
        </div>
        ` : ''}

        <div class="double-line"></div>

        <!-- Footer -->
        <div class="footer center">
          <div>Dibuat oleh: ${order.createdBy.name}</div>
          <div style="margin-top: 5px;">Terima kasih</div>
          <div>atas kepercayaan Anda</div>
          ${isPelunasanPrint ? `
          <div style="margin-top: 3px; font-size: 9px; color: #666;">
            * Order telah dilunasi
          </div>
          ` : order.status === 'antrian' ? `
          <div style="margin-top: 3px; font-size: 9px; color: #666;">
            * Silakan lunasi sisa pembayaran untuk mengambil barang
          </div>
          ` : ''}
        </div>

        <script>
          window.onload = function() {
            setTimeout(function() {
              window.print();
              setTimeout(function() {
                window.close();
              }, 500);
            }, 500);
          }
        </script>
      </body>
      </html>
    `

    return new NextResponse(html, {
      headers: { 
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-cache'
      }
    })
  } catch (error) {
    console.error('print route error', error)
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 })
  }
}
