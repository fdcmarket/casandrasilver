'use client'

import { Dialog, DialogTitle, DialogContent, DialogActions, Button, TextField } from '@mui/material'
import { useState } from 'react'
import { useSession } from 'next-auth/react'

export default function RequestCorrectionModal({ open, detailId, opnameId, onClose }:
  { open: boolean, detailId?: string, opnameId: string, onClose: () => void }) {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const [correctedQuantity, setCorrectedQuantity] = useState<number | ''>('')
  const [correctedWeight, setCorrectedWeight] = useState<number | ''>('')
  const [notes, setNotes] = useState('')

  const onRequest = async () => {
    if (!detailId) return alert('No detail selected')
    const payload = {
      stockOpnameId: opnameId,
      requestedByEmail: userEmail,
      details: [{ detailId, correctedQuantity: Number(correctedQuantity || 0), correctedWeight: Number(correctedWeight || 0), correctionNotes: notes }],
      notes
    }
    const res = await fetch('/api/apps/casandra/stock-opname/correction', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    const j = await res.json()
    if (j.success) { alert('Request correction sent'); onClose() } else alert('Gagal: ' + (j.error ?? 'unknown'))
  }

  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Request Correction</DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField label='Corrected Quantity' type='number' value={correctedQuantity} onChange={e => setCorrectedQuantity(e.target.value === '' ? '' : Number(e.target.value))} />
        <TextField label='Corrected Weight (g)' type='number' value={correctedWeight} onChange={e => setCorrectedWeight(e.target.value === '' ? '' : Number(e.target.value))} />
        <TextField label='Notes' value={notes} onChange={e => setNotes(e.target.value)} multiline rows={3} />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Batal</Button>
        <Button onClick={onRequest}>Kirim Request</Button>
      </DialogActions>
    </Dialog>
  )
}
