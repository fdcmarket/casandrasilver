'use client'

import { useEffect, useMemo, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Card from '@mui/material/Card'
import CardHeader from '@mui/material/CardHeader'
import Button from '@mui/material/Button'
import Checkbox from '@mui/material/Checkbox'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'
import CircularProgress from '@mui/material/CircularProgress'
import { createColumnHelper, flexRender, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import classnames from 'classnames'
import CustomTextField from '@core/components/mui/TextField'
import TablePaginationComponent from '@components/TablePaginationComponentNew'
import tableStyles from '@core/styles/table.module.css'

import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'

// Tambahkan import untuk Drawer
import Drawer from '@mui/material/Drawer'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import OutlinedInput from '@mui/material/OutlinedInput'
import FormHelperText from '@mui/material/FormHelperText'

type User = {
  id: string
  name: string
  email: string
  role: {
    id: string
    name: string
  }
  created_at: string
  updated_at: string
}

type UserResponse = {
  success: boolean
  data: User[]
  pagination: {
    page: number
    limit: number
    totalCount: number
    totalPages: number
  }
}

type Role = {
  id: string
  name: string
}

type CreateUserRequest = {
  name: string
  email: string
  role_id: string
  password: string
  password_confirmation: string
}

const columnHelper = createColumnHelper<User>()

const UserListTable = () => {
  const [rowSelection, setRowSelection] = useState({})
  const [data, setData] = useState<User[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [globalFilter, setGlobalFilter] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [paginationState, setPaginationState] = useState({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState([{ id: 'created_at', desc: true }])

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState<User | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [filterField, setFilterField] = useState('name')
  const [filterOperator, setFilterOperator] = useState('contains')
  const [filterValue, setFilterValue] = useState('')
  const [roleFilter, setRoleFilter] = useState('')

  // State untuk Add User Drawer
  const [addDrawerOpen, setAddDrawerOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formData, setFormData] = useState<CreateUserRequest>({
    name: '',
    email: '',
    role_id: '',
    password: '',
    password_confirmation: ''
  })
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof CreateUserRequest, string>>>({})

  const { lang: locale } = useParams()
  const router = useRouter()

  // Fetch roles untuk filter dan form
  const fetchRoles = async () => {
    try {
      const res = await fetch('/api/apps/casandra/roles/options')
      const json = await res.json()
      if (json.success) {
        setRoles(json.data)
      }
    } catch (error) {
      console.error('Error fetching roles:', error)
    }
  }

  // Fungsi fetch data
  const fetchData = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: (paginationState.pageIndex + 1).toString(),
        limit: paginationState.pageSize.toString(),
        search: globalFilter,
        ...(roleFilter && { role: roleFilter })
      })

      const res = await fetch(`/api/apps/casandra/users?${params}`)
      const json: UserResponse = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      }
    } catch (error) {
      console.error('Error fetching users:', error)
      alert('Gagal memuat data users')
    } finally {
      setIsLoading(false)
    }
  }

  const handleFilterApply = () => {
    setPaginationState(prev => ({ ...prev, pageIndex: 0 }))
    fetchData()
  }

  const handleFilterReset = () => {
    setFilterField('name')
    setFilterOperator('contains')
    setFilterValue('')
    setRoleFilter('')
    setGlobalFilter('')
    setPaginationState(prev => ({ ...prev, pageIndex: 0 }))
  }

  useEffect(() => {
    fetchData()
    fetchRoles()
  }, [paginationState.pageIndex, paginationState.pageSize, sorting])

  // Fungsi hapus
  const handleDeleteClick = (user: User) => {
    setUserToDelete(user)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!userToDelete) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/apps/casandra/users/${userToDelete.id}`, { method: 'DELETE' })
      const result = await res.json()
      if (result.success) {
        fetchData()
      } else {
        alert('Gagal menghapus user: ' + (result.error || 'Unknown error'))
      }
    } catch (err) {
      console.error(err)
      alert('Gagal menghapus user')
    } finally {
      setIsDeleting(false)
      setDeleteDialogOpen(false)
      setUserToDelete(null)
    }
  }

  const cancelDelete = () => {
    setDeleteDialogOpen(false)
    setUserToDelete(null)
  }

  // Fungsi untuk Add User Drawer
  const openAddDrawer = () => {
    setAddDrawerOpen(true)
    setFormErrors({})
  }

  const closeAddDrawer = () => {
    setAddDrawerOpen(false)
    setFormData({
      name: '',
      email: '',
      role_id: '',
      password: '',
      password_confirmation: ''
    })
    setFormErrors({})
  }

  const handleInputChange = (field: keyof CreateUserRequest) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [field]: event.target.value
    }))
    // Clear error ketika user mulai mengetik
    if (formErrors[field]) {
      setFormErrors(prev => ({
        ...prev,
        [field]: ''
      }))
    }
  }

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof CreateUserRequest, string>> = {}

    if (!formData.name.trim()) {
      errors.name = 'Nama wajib diisi'
    }

    if (!formData.email.trim()) {
      errors.email = 'Email wajib diisi'
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Format email tidak valid'
    }

    if (!formData.role_id) {
      errors.role_id = 'Role wajib dipilih'
    }

    if (!formData.password) {
      errors.password = 'Password wajib diisi'
    } else if (formData.password.length < 6) {
      errors.password = 'Password minimal 6 karakter'
    }

    if (!formData.password_confirmation) {
      errors.password_confirmation = 'Konfirmasi password wajib diisi'
    } else if (formData.password !== formData.password_confirmation) {
      errors.password_confirmation = 'Konfirmasi password tidak sama'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch('/api/apps/casandra/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      })

      const result = await res.json()

      if (result.success) {
        // Refresh data dan tutup drawer
        fetchData()
        closeAddDrawer()
        alert('User berhasil ditambahkan')
      } else {
        // Handle error dari server
        if (result.errors) {
          setFormErrors(result.errors)
        } else {
          alert('Gagal menambahkan user: ' + (result.error || 'Unknown error'))
        }
      }
    } catch (error) {
      console.error('Error creating user:', error)
      alert('Terjadi kesalahan saat menambahkan user')
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns = useMemo(() => [
    {
      id: 'select',
      header: ({ table }: any) => (
        <Checkbox
          checked={table.getIsAllRowsSelected()}
          indeterminate={table.getIsSomeRowsSelected()}
          onChange={table.getToggleAllRowsSelectedHandler()}
        />
      ),
      cell: ({ row }: any) => (
        <Checkbox
          checked={row.getIsSelected()}
          indeterminate={row.getIsSomeSelected()}
          onChange={row.getToggleSelectedHandler()}
        />
      )
    },
    columnHelper.accessor('name', {
      header: () => (
        <div
          className='cursor-pointer select-none flex items-center gap-1'
          onClick={() =>
            setSorting([{ id: 'name', desc: sorting[0]?.id === 'name' ? !sorting[0].desc : false }])
          }
        >
          Nama
          {sorting[0]?.id === 'name' && (
            <i className={`tabler-chevron-${sorting[0].desc ? 'down' : 'up'}`} />
          )}
        </div>
      ),
      cell: ({ row }) => <Typography className='font-medium'>{row.original.name}</Typography>
    }),
    columnHelper.accessor('email', {
      header: () => (
        <div
          className='cursor-pointer select-none flex items-center gap-1'
          onClick={() =>
            setSorting([{ id: 'email', desc: sorting[0]?.id === 'email' ? !sorting[0].desc : false }])
          }
        >
          Email
          {sorting[0]?.id === 'email' && (
            <i className={`tabler-chevron-${sorting[0].desc ? 'down' : 'up'}`} />
          )}
        </div>
      ),
      cell: ({ row }) => <Typography>{row.original.email}</Typography>
    }),
    columnHelper.accessor('role.name', {
      header: 'Role',
      cell: ({ row }) => <Typography>{row.original.role?.name}</Typography>
    }),
    columnHelper.accessor('created_at', {
      header: () => (
        <div
          className='cursor-pointer select-none flex items-center gap-1'
          onClick={() =>
            setSorting([{ id: 'created_at', desc: sorting[0]?.id === 'created_at' ? !sorting[0].desc : false }])
          }
        >
          Dibuat Pada
          {sorting[0]?.id === 'created_at' && (
            <i className={`tabler-chevron-${sorting[0].desc ? 'down' : 'up'}`} />
          )}
        </div>
      ),
      cell: ({ row }) => (
        <Typography>{new Date(row.original.created_at).toLocaleDateString('id-ID')}</Typography>
      )
    }),
    {
      id: 'actions',
      header: 'Aksi',
      cell: ({ row }: any) => (
        <div className='flex items-center'>
          <IconButton onClick={() => router.push(`/apps/user-management/users/edit/${row.original.id}`)}>
            <i className='tabler-edit text-textSecondary' />
          </IconButton>
          <IconButton onClick={() => handleDeleteClick(row.original)}>
            <i className='tabler-trash text-error' />
          </IconButton>
        </div>
      )
    }
  ], [data, sorting])

  const table = useReactTable({
    data,
    columns,
    state: { 
      rowSelection, 
      sorting,
      pagination: paginationState
    },
    onSortingChange: setSorting,
    onPaginationChange: setPaginationState,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    pageCount: Math.ceil(totalCount / paginationState.pageSize),
    autoResetPageIndex: false,
    onRowSelectionChange: setRowSelection
  })

  return (
    <>
      <Card>
        <CardHeader title='Manajemen User' />
        <CardHeader title='Filters' />
        <div className='flex flex-col gap-4 p-6'>
          {/* Global Search */}
          <div className='flex items-center gap-4'>
            <CustomTextField
              fullWidth
              value={globalFilter}
              onChange={e => setGlobalFilter(e.target.value)}
              placeholder='Cari nama atau email...'
              onKeyPress={e => e.key === 'Enter' && fetchData()}
            />
            <Button variant='contained' onClick={fetchData}>
              Cari
            </Button>
          </div>

          {/* Advanced Filters */}
          <div className='flex flex-col gap-4 md:flex-row md:items-end'>
            <div className='flex flex-1 flex-col gap-4 md:flex-row'>
              <CustomTextField
                select
                label='Role'
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value)}
                className='min-w-[150px]'
              >
                <MenuItem value=''>Semua Role</MenuItem>
                {roles.map(role => (
                  <MenuItem key={role.id} value={role.name}>
                    {role.name}
                  </MenuItem>
                ))}
              </CustomTextField>

              <CustomTextField
                select
                label='Filter Berdasarkan'
                value={filterField}
                onChange={e => setFilterField(e.target.value)}
                className='min-w-[150px]'
              >
                <MenuItem value='name'>Nama</MenuItem>
                <MenuItem value='email'>Email</MenuItem>
                <MenuItem value='role.name'>Role</MenuItem>
              </CustomTextField>

              <CustomTextField
                select
                label='Operator'
                value={filterOperator}
                onChange={e => setFilterOperator(e.target.value)}
                className='min-w-[150px]'
              >
                <MenuItem value='contains'>Mengandung Kata</MenuItem>
                <MenuItem value='startsWith'>Diawali Dengan</MenuItem>
                <MenuItem value='equals'>Sama Dengan</MenuItem>
              </CustomTextField>

              <CustomTextField
                fullWidth
                label='Nilai Filter'
                value={filterValue}
                onChange={e => setFilterValue(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && handleFilterApply()}
                placeholder='Masukkan nilai filter...'
              />
            </div>

            <div className='flex gap-2'>
              <Button variant='contained' onClick={handleFilterApply}>
                Terapkan Filter
              </Button>
              <Button variant='tonal' onClick={handleFilterReset}>
                Reset
              </Button>
            </div>
          </div>
        </div>
        <Divider />

        {/* Action Buttons */}
        <div className='flex flex-wrap items-center justify-between gap-4 p-6'>
          <div className='flex items-center gap-4'>
            <CustomTextField
              select
              value={table.getState().pagination.pageSize}
              onChange={e => table.setPageSize(Number(e.target.value))}
              className='w-[120px]'
            >
              <MenuItem value='10'>10</MenuItem>
              <MenuItem value='25'>25</MenuItem>
              <MenuItem value='50'>50</MenuItem>
            </CustomTextField>
            
            <Button
              color='secondary'
              variant='tonal'
              startIcon={<i className='tabler-upload' />}
            >
              Export
            </Button>

            {Object.keys(rowSelection).length > 0 && (
              <Button
                color='error'
                variant='tonal'
                startIcon={<i className='tabler-trash' />}
                onClick={() => {
                  const selectedUsers = table.getSelectedRowModel().rows.map(row => row.original)
                  if (selectedUsers.length > 0) {
                    setUserToDelete(selectedUsers[0])
                    setDeleteDialogOpen(true)
                  }
                }}
              >
                Hapus {Object.keys(rowSelection).length} terpilih
              </Button>
            )}
          </div>

          <Button
            variant='contained'
            startIcon={<i className='tabler-plus' />}
            onClick={openAddDrawer}
          >
            Tambah User
          </Button>
        </div>
        <Divider />

        <div className='overflow-x-auto'>
          <table className={tableStyles.table}>
            <thead>
              {table.getHeaderGroups().map(headerGroup => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map(header => (
                    <th key={header.id}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={columns.length} className='text-center py-8'>
                    <CircularProgress />
                  </td>
                </tr>
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className='text-center py-8'>
                    Tidak ada data user yang ditemukan
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map(row => (
                  <tr key={row.id} className={row.getIsSelected() ? 'bg-actionSelected' : ''}>
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          component={() => (
            <TablePaginationComponent
              table={table}
              totalCount={totalCount}
              pageSize={paginationState.pageSize}
              currentPage={paginationState.pageIndex + 1}
              onPageChange={page => setPaginationState(prev => ({ ...prev, pageIndex: page - 1 }))}
              onPageSizeChange={newSize => setPaginationState({ pageIndex: 0, pageSize: newSize })}
              isLoading={isLoading}
            />
          )}
          count={totalCount}
          rowsPerPage={paginationState.pageSize}
          page={paginationState.pageIndex}
          onPageChange={(_, page) => setPaginationState(prev => ({ ...prev, pageIndex: page }))}
        />

        {/* Delete Dialog */}
        <Dialog open={deleteDialogOpen} onClose={cancelDelete}>
          <DialogTitle>Konfirmasi Hapus</DialogTitle>
          <DialogContent>
            <DialogContentText>
              Apakah Anda yakin ingin menghapus user{" "}
              <Typography component="span" fontWeight="bold">{userToDelete?.name}</Typography>?
              <br />
              <Typography component="span" color="error" fontSize="14px">
                Tindakan ini tidak dapat dibatalkan.
              </Typography>
            </DialogContentText>
          </DialogContent>
          <DialogActions>
            <Button onClick={cancelDelete} disabled={isDeleting}>Batal</Button>
            <Button onClick={confirmDelete} color='error' variant='contained' disabled={isDeleting}>
              {isDeleting ? 'Menghapus...' : 'Hapus'}
            </Button>
          </DialogActions>
        </Dialog>
      </Card>

      {/* Add User Drawer */}
      <Drawer
        anchor="right"
        open={addDrawerOpen}
        onClose={closeAddDrawer}
        PaperProps={{
          sx: { width: { xs: '100%', sm: 500 } }
        }}
      >
        <Box className="flex flex-col h-full">
          {/* Header */}
          <Box className="flex items-center justify-between p-6 border-b">
            <Typography variant="h5" component="h2">
              Tambah User Baru
            </Typography>
            <IconButton onClick={closeAddDrawer}>
              <i className="tabler-x" />
            </IconButton>
          </Box>

          {/* Form */}
          <Box 
            component="form" 
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto p-6"
          >
            <div className="space-y-4">
              {/* Nama */}
              <CustomTextField
                fullWidth
                label="Nama"
                value={formData.name}
                onChange={handleInputChange('name')}
                error={!!formErrors.name}
                helperText={formErrors.name}
                placeholder="Masukkan nama lengkap"
              />

              {/* Email */}
              <CustomTextField
                fullWidth
                label="Email"
                type="email"
                value={formData.email}
                onChange={handleInputChange('email')}
                error={!!formErrors.email}
                helperText={formErrors.email}
                placeholder="Masukkan alamat email"
              />

              {/* Role */}
              <CustomTextField
                select
                fullWidth
                label="Role"
                value={formData.role_id}
                onChange={handleInputChange('role_id')}
                error={!!formErrors.role_id}
                helperText={formErrors.role_id}
              >
                <MenuItem value="">Pilih Role</MenuItem>
                {roles.map(role => (
                  <MenuItem key={role.id} value={role.id}>
                    {role.name}
                  </MenuItem>
                ))}
              </CustomTextField>

              {/* Password */}
              <CustomTextField
                fullWidth
                label="Password"
                type="password"
                value={formData.password}
                onChange={handleInputChange('password')}
                error={!!formErrors.password}
                helperText={formErrors.password}
                placeholder="Masukkan password"
              />

              {/* Confirm Password */}
              <CustomTextField
                fullWidth
                label="Konfirmasi Password"
                type="password"
                value={formData.password_confirmation}
                onChange={handleInputChange('password_confirmation')}
                error={!!formErrors.password_confirmation}
                helperText={formErrors.password_confirmation}
                placeholder="Konfirmasi password"
              />
            </div>
          </Box>

          {/* Footer Actions */}
          <Box className="flex gap-3 justify-end p-6 border-t">
            <Button
              variant="tonal"
              onClick={closeAddDrawer}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button
              variant="contained"
              onClick={handleSubmit}
              disabled={isSubmitting}
              startIcon={isSubmitting ? <CircularProgress size={16} /> : null}
            >
              {isSubmitting ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </Box>
        </Box>
      </Drawer>
    </>
  )
}

export default UserListTable