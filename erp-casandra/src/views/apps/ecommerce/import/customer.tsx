'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import ImportExcel from '../../../../components/ImportExcel'

export default function CustomerManagement() {
  const [importCustomerDialogOpen, setImportCustomerDialogOpen] = useState(false)
  const [importUserDialogOpen, setImportUserDialogOpen] = useState(false)
  const [importStockItemDialogOpen, setImportStockItemDialogOpen] = useState(false)
  const [importStockInboundDialogOpen, setImportStockInboundDialogOpen] = useState(false)
  const [importStockInboundDetailsDialogOpen, setImportStockInboundDetailsDialogOpen] = useState(false)
  const [importSalesDialogOpen, setImportSalesDialogOpen] = useState(false)
  const handleImportSuccess = (module: string) => {
    // Refresh data setelah import berhasil
    console.log(`Import berhasil untuk ${module}, refresh data...`)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <Button
        variant="contained"
        startIcon={<i className="tabler-upload" />}
        onClick={() => setImportCustomerDialogOpen(true)}
        style={{ backgroundColor: '#1976d2', color: '#fff' }}
      >
        Import Customer
      </Button>

      <ImportExcel
        open={importCustomerDialogOpen}
        onClose={() => setImportCustomerDialogOpen(false)}
        onSuccess={() => handleImportSuccess('customers')}
        module="customers"
      />

      <Button
        variant="contained"
        startIcon={<i className="tabler-upload" />}
        onClick={() => setImportUserDialogOpen(true)}
        style={{ backgroundColor: '#1976d2', color: '#fff' }}
      >
        Import Users
      </Button>

      <ImportExcel
        open={importUserDialogOpen}
        onClose={() => setImportUserDialogOpen(false)}
        onSuccess={() => handleImportSuccess('users')}
        module="users"
      />

      <Button
        variant="contained"
        startIcon={<i className="tabler-upload" />}
        onClick={() => setImportStockItemDialogOpen(true)}
        style={{ backgroundColor: '#1976d2', color: '#fff' }}
      >
        Import Stok Item
      </Button>

      <ImportExcel
        open={importStockItemDialogOpen}
        onClose={() => setImportStockItemDialogOpen(false)}
        onSuccess={() => handleImportSuccess('stock-items')}
        module="stock-items"
      />

      <Button
        variant="contained"
        startIcon={<i className="tabler-upload" />}
        onClick={() => setImportStockInboundDialogOpen(true)}
        style={{ backgroundColor: '#1976d2', color: '#fff' }}
      >
        Import Stok Masuk Header
      </Button>

      <ImportExcel
        open={importStockInboundDialogOpen}
        onClose={() => setImportStockInboundDialogOpen(false)}
        onSuccess={() => handleImportSuccess('stock-inbound')}
        module="stock-inbound"
      />

      <Button
        variant="contained"
        startIcon={<i className="tabler-upload" />}
        onClick={() => setImportStockInboundDetailsDialogOpen(true)}
        style={{ backgroundColor: '#1976d2', color: '#fff' }}
      >
        Import Stok Masuk Details
      </Button>

      <ImportExcel
        open={importStockInboundDetailsDialogOpen}
        onClose={() => setImportStockInboundDetailsDialogOpen(false)}
        onSuccess={() => handleImportSuccess('stock-inbound-details')}
        module="stock-inbound-details"
      />

      <Button
        variant="contained"
        startIcon={<i className="tabler-upload" />}
        onClick={() => setImportSalesDialogOpen(true)}
        style={{ backgroundColor: '#1976d2', color: '#fff' }}
      >
        Import Sales
      </Button>

      <ImportExcel
        open={importSalesDialogOpen}
        onClose={() => setImportSalesDialogOpen(false)}
        onSuccess={() => handleImportSuccess('sales')}
        module="sales"
      />
    </div>
  )
}