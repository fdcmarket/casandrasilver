'use client'

import { useRef, useEffect, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import QRCode from 'react-qr-code'

const BarcodeLabel = ({ barcode, name, weight, price }: any) => (
  <div
  //25mm
    style={{
      width: '25mm', //8.3cm -> 83mm
      height: '15mm',//2.5cm -> 25mm
      border: '1px solid #000',
      padding: '2px',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'space-between',
      fontSize: '8px',
      fontFamily: 'Arial, sans-serif'
    }}
  >
    <div style={{ fontWeight: 'bold', fontSize: '7px', textAlign: 'center' }}>
      {name}
    </div>
    <QRCode
      value={barcode}
      size={64}
      style={{ height: "auto", maxWidth: "100%", width: "100%" }}
    />
    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
      {weight && <span>{weight}gr</span>}
      {price && <span>Rp{price}</span>}
    </div>
  </div>
)

export default function PrintPage({ inboundId, userEmail }: { inboundId: string, userEmail: string }) {
  const printRef = useRef(null)
  const [data, setData] = useState<any[]>([])

  const handlePrint = useReactToPrint({
    content: () => printRef.current,
    onAfterPrint: async () => {
      // simpan log print setelah berhasil print
      await fetch('/api/apps/casandra/barcode/print-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail,
          inboundId,
          details: data.map(d => ({
            stockDetailId: d.stockDetailId,
            itemId: d.itemId,
            linkId: d.linkId || null
          }))
        })
      })
    }
  })

  useEffect(() => {
    fetch(`/api/apps/casandra/stock-inbound/${inboundId}/barcode`)
      .then(res => res.json())
      .then(res => {
        if (res.success) setData(res.data)
      })
  }, [inboundId])

  return (
    <div>
      <button
        onClick={handlePrint}
        style={{ padding: '6px 12px', background: '#333', color: '#fff', marginBottom: '10px' }}
      >
        Print Barcode
      </button>

      <div
        ref={printRef}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(30mm, 1fr))',
          gap: '5px',
          padding: '10px'
        }}
      >
        {data.map((item, idx) => (
          <BarcodeLabel key={idx} {...item} />
        ))}
      </div>
    </div>
  )
}
