'use client'

import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField } from '@mui/material'
import { useState } from 'react'
import { useSession } from 'next-auth/react'

export default function RollbackModal({ open, opnameId, onClose }:
  { open: boolean, opnameId?: string, onClose: () => void }) {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const [snapshotStr, setSnapshotStr] = useState('')

  const doRollback = async () => {
    if (!opnameId) return
    const snapshotIds = snapshotStr.split(',').map(s => s.trim()).filter(Boolean)
    const payload = { snapshotIds, userEmail, notes: 'rollback via UI' }
    const res = await fetch(`/api/apps/casandra/stock-opname/${opnameId}/rollback`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    const j = await res.json()
    if (j.success) { alert('Rollback sukses'); onClose() } else alert('Gagal: ' + (j.error ?? 'unknown'))
  }

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Rollback</DialogTitle>
      <DialogContent>
        <TextField label='Snapshot IDs (comma separated)' value={snapshotStr} onChange={e => setSnapshotStr(e.target.value)} fullWidth multiline />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Batal</Button>
        <Button onClick={doRollback}>Rollback</Button>
      </DialogActions>
    </Dialog>
  )
}
