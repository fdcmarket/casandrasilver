'use client'

import { Dialog, DialogTitle, DialogContent, DialogActions, Button, Table, TableHead, TableRow, TableCell, TableBody } from '@mui/material'
import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'

export default function CorrectionReview({ open, opnameId, onClose }:
  { open: boolean, opnameId?: string, onClose: () => void }) {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const [corrections, setCorrections] = useState<any[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open || !opnameId) return
    setLoading(true)
    fetch(`/api/apps/casandra/stock-opname/${opnameId}`).then(r => r.json()).then(j => {
      setCorrections(j?.data?.corrections ?? [])
    }).finally(()=>setLoading(false))
  }, [open, opnameId])

  const act = async (id:string, action:'approve'|'reject') => {
    const payload = { action, userEmail, approvalNotes: `${action} by owner` }
    const res = await fetch(`/api/apps/casandra/stock-opname/correction/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    const j = await res.json()
    if (j.success) { alert('Done'); onClose() } else alert('Error: ' + (j.error ?? 'unknown'))
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='lg'>
      <DialogTitle>Review Corrections</DialogTitle>
      <DialogContent>
        <Table>
          <TableHead>
            <TableRow><TableCell>Requested By</TableCell><TableCell>Status</TableCell><TableCell>Details</TableCell><TableCell>Aksi</TableCell></TableRow>
          </TableHead>
          <TableBody>
            {corrections.map(c => (
              <TableRow key={c.id}>
                <TableCell>{c.requestedBy?.name ?? c.requestedBy?.email}</TableCell>
                <TableCell>{c.status}</TableCell>
                <TableCell>
                  {c.details.map((d:any) => (
                    <div key={d.id}>Detail: {d.detailId} → qty {d.correctedQuantity} weight {d.correctedWeight}</div>
                  ))}
                </TableCell>
                <TableCell>
                  <Button onClick={() => act(c.id, 'approve')} size='small'>Approve</Button>
                  <Button onClick={() => act(c.id, 'reject')} size='small' color='error'>Reject</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogContent>
      <DialogActions><Button onClick={onClose}>Tutup</Button></DialogActions>
    </Dialog>
  )
}
