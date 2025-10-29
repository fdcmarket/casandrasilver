// src/app/api/apps/casandra/service-transactions/[id]/print/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '../../../../../../../libs/prisma'

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const trx = await prisma.serviceTransaction.findUnique({
      where: { id },
      include: { created_by: { select: { name: true } } }
    })
    if (!trx) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 })

    const html = `
      <!doctype html>
      <html>
      <head>
        <meta charset="utf-8"/>
        <title>Struk ${trx.code}</title>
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
          <div>NOTA SERVIS / CUCI</div>
        </div>

        <div class="line"></div>

        <!-- Transaction Info -->
        <div class="item">
          <div class="item-label">Kode:</div>
          <div class="item-value bold">${trx.code}</div>
        </div>
        <div class="item">
          <div class="item-label">Tanggal:</div>
          <div class="item-value">${new Date(trx.date).toLocaleDateString('id-ID')}</div>
        </div>
        <div class="item">
          <div class="item-label">Waktu:</div>
          <div class="item-value">${new Date(trx.date).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}</div>
        </div>

        <div class="line"></div>

        <!-- Customer & Service Info -->
        <div class="item">
          <div class="item-label">Pelanggan:</div>
          <div class="item-value">${trx.customer_name}</div>
        </div>
        <div class="item">
          <div class="item-label">Jenis:</div>
          <div class="item-value">${trx.service_type === 'repair' ? 'PERBAIKAN' : 'CUCI'}</div>
        </div>
        ${trx.item_name ? `
        <div class="item">
          <div class="item-label">Barang:</div>
          <div class="item-value">${trx.item_name}</div>
        </div>
        ` : ''}

        <div class="line"></div>

        <!-- Description -->
        ${trx.description ? `
        <div class="item">
          <div class="item-label">Keterangan:</div>
        </div>
        <div style="margin-bottom: 3px;">${trx.description}</div>
        <div class="line"></div>
        ` : ''}

        <!-- Amount -->
        <div class="item bold">
          <div class="item-label">TOTAL:</div>
          <div class="item-value">Rp ${Number(trx.amount).toLocaleString('id-ID')}</div>
        </div>

        <div class="double-line"></div>

        <!-- Footer -->
        <div class="footer center">
          <div>Dibuat oleh: ${trx.created_by?.name || '-'}</div>
          <div style="margin-top: 5px;">Terima kasih</div>
          <div>atas kepercayaan Anda</div>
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
