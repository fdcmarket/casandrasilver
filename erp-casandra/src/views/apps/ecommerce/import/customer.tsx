'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import ImportExcel from '../../../../components/ImportExcel'

export default function CustomerManagement() {
  const [importDialogOpen, setImportDialogOpen] = useState(false)

  const handleImportSuccess = () => {
    // Refresh data customer setelah import berhasil
    console.log('Import berhasil, refresh data...')
  }

  return (
    <div>
      <Button
        variant="contained"
        startIcon={<i className="tabler-upload" />}
        onClick={() => setImportDialogOpen(true)}
      >
        Import Customer
      </Button>

      <ImportExcel
        open={importDialogOpen}
        onClose={() => setImportDialogOpen(false)}
        onSuccess={handleImportSuccess}
        module="customers"
      />
    </div>
  )
}