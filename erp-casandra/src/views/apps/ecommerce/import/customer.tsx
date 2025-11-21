'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import ImportExcel from '../../../../components/ImportExcel'

export default function CustomerManagement() {
  const [importCustomerDialogOpen, setImportCustomerDialogOpen] = useState(false)
  const [importUserDialogOpen, setImportUserDialogOpen] = useState(false)

  const handleImportSuccess = (module: string) => {
    // Refresh data setelah import berhasil
    console.log(`Import berhasil untuk ${module}, refresh data...`)
  }

  return (
    <div>
      <Button
        variant="contained"
        startIcon={<i className="tabler-upload" />}
        onClick={() => setImportCustomerDialogOpen(true)}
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
      >
        Import Users
      </Button>

      <ImportExcel
        open={importUserDialogOpen}
        onClose={() => setImportUserDialogOpen(false)}
        onSuccess={() => handleImportSuccess('users')}
        module="users"
      />
    </div>
  )
}