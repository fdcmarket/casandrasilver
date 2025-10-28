'use client'

import { useState, useEffect } from 'react'
import {
  Box,
  Button,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  CircularProgress,
  IconButton,
  Dialog,
  DialogActions,
  DialogTitle,
  DialogContent,
  TextField
} from '@mui/material'
import { Edit, Delete, Add } from '@mui/icons-material'
import AddExpenseDrawer from './AddExpenseDrawer'

export default function ExpenseListTable() {
  const [expenses, setExpenses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [openDrawer, setOpenDrawer] = useState(false)
  const [selectedExpense, setSelectedExpense] = useState<any | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [expenseToDelete, setExpenseToDelete] = useState<any | null>(null)
  const [search, setSearch] = useState('')

  const fetchExpenses = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/apps/casandra/finance/expenses?page=1&limit=10&search=${encodeURIComponent(search)}`)
      const result = await res.json()
      if (result.success) {
        setExpenses(result.data)
      } else {
        console.error('Gagal memuat data pengeluaran:', result.error)
      }
    } catch (err) {
      console.error('Error fetching expenses:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchExpenses()
  }, [search])

  const handleAdd = () => {
    setSelectedExpense(null)
    setOpenDrawer(true)
  }

  const handleEdit = (expense: any) => {
    setSelectedExpense(expense)
    setOpenDrawer(true)
  }

  const handleDelete = async () => {
    if (!expenseToDelete) return
    try {
      const res = await fetch(`/api/apps/casandra/finance/expenses/${expenseToDelete.id}`, {
        method: 'DELETE'
      })
      const result = await res.json()
      if (result.success) {
        fetchExpenses()
      } else {
        alert('Gagal menghapus data')
      }
    } catch (err) {
      console.error(err)
    } finally {
      setConfirmDelete(false)
      setExpenseToDelete(null)
    }
  }

  return (
    <>
      <Card>
        <CardContent>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h5" fontWeight="bold">
              Daftar Pengeluaran (Expense)
            </Typography>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={handleAdd}
            >
              Tambah
            </Button>
          </Box>

          <Box mb={2}>
            <TextField
              fullWidth
              placeholder="Cari kode atau deskripsi..."
              size="small"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </Box>

          {loading ? (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight={200}>
              <CircularProgress />
            </Box>
          ) : (
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Kode</TableCell>
                    <TableCell>Tanggal</TableCell>
                    <TableCell align="right">Jumlah</TableCell>
                    <TableCell>Deskripsi</TableCell>
                    <TableCell>Bukti</TableCell>
                    <TableCell align="center">Aksi</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {expenses.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} align="center">
                        Tidak ada data
                      </TableCell>
                    </TableRow>
                  ) : (
                    expenses.map(expense => (
                      <TableRow key={expense.id}>
                        <TableCell>{expense.code}</TableCell>
                        <TableCell>
                          {new Date(expense.date).toLocaleDateString('id-ID')}
                        </TableCell>
                        <TableCell align="right">
                          Rp {Number(expense.amount).toLocaleString('id-ID')}
                        </TableCell>
                        <TableCell>{expense.description || '-'}</TableCell>
                        <TableCell>
                          {expense.image_path_url ? (
                            <a href={expense.image_path_url} target="_blank" rel="noreferrer">
                              Lihat
                            </a>
                          ) : (
                            '-'
                          )}
                        </TableCell>
                        <TableCell align="center">
                          <IconButton color="primary" onClick={() => handleEdit(expense)}>
                            <Edit />
                          </IconButton>
                          <IconButton
                            color="error"
                            onClick={() => {
                              setExpenseToDelete(expense)
                              setConfirmDelete(true)
                            }}
                          >
                            <Delete />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </CardContent>
      </Card>

      {/* Drawer Tambah/Edit */}
      <AddExpenseDrawer
        open={openDrawer}
        onClose={() => setOpenDrawer(false)}
        onSaved={fetchExpenses}
        editData={selectedExpense}
      />

      {/* Dialog Konfirmasi Delete */}
      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)}>
        <DialogTitle>Konfirmasi Hapus</DialogTitle>
        <DialogContent>
          Apakah kamu yakin ingin menghapus data <b>{expenseToDelete?.code}</b>?
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)}>Batal</Button>
          <Button color="error" onClick={handleDelete}>
            Hapus
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
