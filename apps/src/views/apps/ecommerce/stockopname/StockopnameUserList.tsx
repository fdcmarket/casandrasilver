// StockOpnameUserList.tsx
'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import {
  Card, CardHeader, CardContent, Typography, Box, Button,
  Table, TableHead, TableRow, TableCell, TableBody, Chip
} from '@mui/material'

const statusColor = {
  draft: 'default',
  active: 'info',
  submitted: 'warning',
  completed: 'info',
  approved: 'success',
  rejected: 'error'
}

export default function StockOpnameUserList() {
  const { data: session } = useSession()
  const userEmail = session?.user?.email
  const router = useRouter()
  const [opnames, setOpnames] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  const fetchUserOpnames = async () => {
    if (!userEmail) return
    
    setLoading(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock-opname/user?userEmail=${userEmail}&status=active`)
      const json = await res.json()
      if (json.success) setOpnames(json.data)
    } catch (error) {
      console.error('Error fetching user opnames:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUserOpnames()
  }, [userEmail])

  if (loading) return <Typography>Loading...</Typography>

  return (
    <Card>
      <CardHeader title="Stock Opname yang Perlu Diinput" />
      <CardContent>
        {opnames.length === 0 ? (
          <Typography>Tidak ada stock opname yang perlu diinput</Typography>
        ) : (
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Kode</TableCell>
                <TableCell>Tanggal</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Item yang Diinput</TableCell>
                <TableCell>Aksi</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {opnames.map((opname) => (
                <TableRow key={opname.id}>
                  <TableCell>{opname.code}</TableCell>
                  <TableCell>{new Date(opname.date).toLocaleDateString('id-ID')}</TableCell>
                  <TableCell>
                    <Chip label={opname.status} color={statusColor[opname.status] || 'default'} />
                  </TableCell>
                  <TableCell>{opname.details.length} item</TableCell>
                  <TableCell>
                    <Button 
                      variant="outlined" 
                      onClick={() => router.push(`/apps/casandra/stok/stokpname/${opname.id}`)}
                    >
                      Input Data
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
