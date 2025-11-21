'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'

type StockOpnameResponse = {
  id: string
  code: string
  date: string
  status: 'draft' | 'active' | 'completed' | 'approved' | 'cancelled' | 'inactive'
  totalWeight: number
  totalQuantity: number
  actualTotalWeight: number
  actualTotalQuantity: number
  adjustmentRequired: boolean
  adjustmentRequested: boolean
  adjustmentApproved: boolean
  notes?: string
  created_at: string
  createdBy: { id: string; name: string }
  approvedBy?: { id: string; name: string } | null
  _count: { details: number }
}

const StockOpnameListTable = () => {
  const [data, setData] = useState<StockOpnameResponse[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  
  // Sorting
  const [sortBy, setSortBy] = useState('created_at')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')
  
  // Search and Filter
  const [searchTerm, setSearchTerm] = useState('')
  const [filterField, setFilterField] = useState('code')
  const [filterOperator, setFilterOperator] = useState('contains')
  const [filterValue, setFilterValue] = useState('')
  
  // Dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<StockOpnameResponse | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [approveDialogOpen, setApproveDialogOpen] = useState(false)
  const [itemToApprove, setItemToApprove] = useState<StockOpnameResponse | null>(null)
  const [isApproving, setIsApproving] = useState(false)
  const { data: session } = useSession()
  
  // Filter options
  const filterFields = [
    { value: 'code', label: 'Kode' },
    { value: 'date', label: 'Tanggal' },
    { value: 'notes', label: 'Catatan' },
    { value: 'createdBy.name', label: 'Dibuat Oleh' }
  ]

  const filterOperators = [
    { value: 'contains', label: 'Mengandung Kata' },
    { value: 'startsWith', label: 'Diawali Dengan' },
    { value: 'endsWith', label: 'Diakhiri Dengan' },
    { value: 'equals', label: 'Sama Dengan' }
  ]

  const statusOptions = [
    { value: '', label: 'Semua Status' },
    { value: 'draft', label: 'Draft' },
    { value: 'active', label: 'Aktif' },
    { value: 'completed', label: 'Selesai' },
    { value: 'approved', label: 'Disetujui' },
    { value: 'cancelled', label: 'Dibatalkan' }
  ]

  // Status styling
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800'
      case 'active': return 'bg-blue-100 text-blue-800'
      case 'completed': return 'bg-yellow-100 text-yellow-800'
      case 'approved': return 'bg-green-100 text-green-800'
      case 'cancelled': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return 'Draft'
      case 'active': return 'Aktif'
      case 'completed': return 'Selesai'
      case 'approved': return 'Disetujui'
      case 'cancelled': return 'Dibatalkan'
      default: return status
    }
  }

  // Fetch data function
  const fetchData = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: pageSize.toString(),
        sortBy: sortBy,
        sortOrder: sortOrder
      })

      if (searchTerm) {
        params.append('search', searchTerm)
      }

      if (filterField && filterValue) {
        params.append('filterField', filterField)
        params.append('filterOperator', filterOperator)
        params.append('filterValue', filterValue)
      }

      const res = await fetch(`/api/apps/casandra/stock-opname?${params}`)
      const json = await res.json()

      if (json.success) {
        setData(json.data)
        setTotalCount(json.pagination.totalCount)
      } else {
        console.error('API Error:', json.error)
        setData([])
        setTotalCount(0)
      }
    } catch (error) {
      console.error('Error fetching data:', error)
      alert('Gagal memuat data stock opname')
      setData([])
      setTotalCount(0)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [currentPage, pageSize, sortBy, sortOrder])

  // Handle filter apply
  const handleFilterApply = () => {
    setCurrentPage(1)
    fetchData()
  }

  // Handle filter reset
  const handleFilterReset = () => {
    setFilterField('code')
    setFilterOperator('contains')
    setFilterValue('')
    setSearchTerm('')
    setCurrentPage(1)
    fetchData()
  }

  // Handle sort
  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortOrder('desc')
    }
  }

  // Delete functions
  const handleDeleteClick = (item: StockOpnameResponse) => {
    setItemToDelete(item)
    setDeleteDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!itemToDelete) return
    setIsDeleting(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock-opname/${itemToDelete.id}`, { 
        method: 'DELETE' 
      })
      const result = await res.json()
      if (result.success) {
        fetchData()
        alert('Stock opname berhasil dihapus')
      } else {
        alert('Gagal menghapus data: ' + (result.error || 'Unknown error'))
      }
    } catch (err) {
      console.error(err)
      alert('Gagal menghapus data')
    } finally {
      setIsDeleting(false)
      setDeleteDialogOpen(false)
      setItemToDelete(null)
    }
  }

  const cancelDelete = () => {
    setDeleteDialogOpen(false)
    setItemToDelete(null)
  }

  // Approve functions
  const handleApproveClick = (item: StockOpnameResponse) => {
    setItemToApprove(item)
    setApproveDialogOpen(true)
  }

  const confirmApprove = async () => {
    if (!itemToApprove) return
    setIsApproving(true)
    try {
      const userEmail = 'admin@example.com' // Get from session
      const res = await fetch(`/api/apps/casandra/stock-opname/${itemToApprove.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'approved',
          approved_by_email: userEmail
        })
      })
      const result = await res.json()
      if (result.success) {
        fetchData()
        alert('Stock opname berhasil disetujui')
      } else {
        alert('Gagal menyetujui: ' + (result.error || 'Unknown error'))
      }
    } catch (err) {
      console.error(err)
      alert('Gagal menyetujui data')
    } finally {
      setIsApproving(false)
      setApproveDialogOpen(false)
      setItemToApprove(null)
    }
  }

  const cancelApprove = () => {
    setApproveDialogOpen(false)
    setItemToApprove(null)
  }

  const totalPages = Math.ceil(totalCount / pageSize)

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="bg-white rounded-lg shadow-lg">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <h1 className="text-2xl font-bold text-gray-900">Daftar Stock Opname</h1>
        </div>

        {/* Filters Section */}
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Filters</h2>
          
          {/* Global Search */}
          <div className="flex items-center gap-4 mb-4">
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Cari di semua kolom..."
              onKeyPress={e => e.key === 'Enter' && handleFilterApply()}
              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
            <button 
              onClick={handleFilterApply}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Cari
            </button>
          </div>

          {/* Advanced Filters */}
          <div className="flex flex-col gap-4 md:flex-row md:items-end">
            <div className="flex flex-1 flex-col gap-4 md:flex-row">
              <select
                value={filterField}
                onChange={e => setFilterField(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-w-[150px]"
              >
                {filterFields.map(field => (
                  <option key={field.value} value={field.value}>
                    {field.label}
                  </option>
                ))}
              </select>

              <select
                value={filterOperator}
                onChange={e => setFilterOperator(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 min-w-[150px]"
              >
                {filterOperators.map(operator => (
                  <option key={operator.value} value={operator.value}>
                    {operator.label}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={filterValue}
                onChange={e => setFilterValue(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && handleFilterApply()}
                placeholder="Masukkan nilai filter..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="flex gap-2">
              <button 
                onClick={handleFilterApply}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Terapkan Filter
              </button>
              <button 
                onClick={handleFilterReset}
                className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
              >
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-6 border-b border-gray-200">
          <div className="flex items-center gap-4">
            <select
              value={pageSize}
              onChange={e => setPageSize(Number(e.target.value))}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-[120px]"
            >
              <option value="10">10</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
            
            <button className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 flex items-center gap-2">
              <span>📤</span>
              Export
            </button>
          </div>

          <button
            onClick={() => {
              // In real app: router.push('/en/apps/casandra/stock-opname/create')
              console.log('Navigate to create stock opname')
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <span>+</span>
            Buat Stock Opname
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50">
                <th className="px-4 py-3 text-left border-b">
                  <button
                    onClick={() => handleSort('code')}
                    className="flex items-center gap-1 font-medium text-gray-900 hover:text-blue-600"
                  >
                    Kode Stock Opname
                    {sortBy === 'code' && (
                      <span className="text-xs">
                        {sortOrder === 'desc' ? '↓' : '↑'}
                      </span>
                    )}
                  </button>
                </th>
                <th className="px-4 py-3 text-left border-b">
                  <button
                    onClick={() => handleSort('date')}
                    className="flex items-center gap-1 font-medium text-gray-900 hover:text-blue-600"
                  >
                    Tanggal
                    {sortBy === 'date' && (
                      <span className="text-xs">
                        {sortOrder === 'desc' ? '↓' : '↑'}
                      </span>
                    )}
                  </button>
                </th>
                <th className="px-4 py-3 text-left border-b">
                  <button
                    onClick={() => handleSort('createdBy.name')}
                    className="flex items-center gap-1 font-medium text-gray-900 hover:text-blue-600"
                  >
                    Operator
                    {sortBy === 'createdBy.name' && (
                      <span className="text-xs">
                        {sortOrder === 'desc' ? '↓' : '↑'}
                      </span>
                    )}
                  </button>
                </th>
                <th className="px-4 py-3 text-left border-b">Status</th>
                <th className="px-4 py-3 text-right border-b">Total Berat (g)</th>
                <th className="px-4 py-3 text-right border-b">Total Jumlah</th>
                <th className="px-4 py-3 text-right border-b">Berat Nyata (g)</th>
                <th className="px-4 py-3 text-right border-b">Jumlah Nyata</th>
                <th className="px-4 py-3 text-center border-b">Penyesuaian</th>
                <th className="px-4 py-3 text-center border-b">Request</th>
                <th className="px-4 py-3 text-center border-b">Approved</th>
                <th className="px-4 py-3 text-center border-b">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={12} className="text-center py-8">
                    <div className="flex justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    </div>
                  </td>
                </tr>
              ) : data.length === 0 ? (
                <tr>
                  <td colSpan={12} className="text-center py-8 text-gray-500">
                    Tidak ada data yang ditemukan
                  </td>
                </tr>
              ) : (
                data.map(row => (
                  <tr key={row.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{row.code}</td>
                    <td className="px-4 py-3">{new Date(row.date).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{row.createdBy?.name}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(row.status)}`}>
                        {getStatusLabel(row.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">{row.totalWeight?.toFixed(2) || '0.00'}</td>
                    <td className="px-4 py-3 text-right">{row.totalQuantity || 0}</td>
                    <td className="px-4 py-3 text-right">{row.actualTotalWeight?.toFixed(2) || '0.00'}</td>
                    <td className="px-4 py-3 text-right">{row.actualTotalQuantity || 0}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        row.adjustmentRequired ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'
                      }`}>
                        {row.adjustmentRequired ? 'Perlu' : 'Tidak'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        row.adjustmentRequested ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {row.adjustmentRequested ? 'Ya' : 'Tidak'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        row.adjustmentApproved ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {row.adjustmentApproved ? 'Ya' : 'Tidak'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => {
                            console.log('Edit stock opname:', row.id)
                          }}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                          title="Edit"
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDeleteClick(row)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                          title="Delete"
                        >
                          🗑️
                        </button>
                        <button
                          onClick={() => {
                            console.log('Print stock opname:', row.id)
                          }}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                          title="Print"
                        >
                          🖨️
                        </button>
                        <button
                          onClick={() => {
                            console.log('Correction stock opname:', row.id)
                          }}
                          className="p-1 text-yellow-600 hover:bg-yellow-50 rounded"
                          title="Koreksi"
                        >
                          ⚙️
                        </button>
                        {row.status === 'completed' && !row.adjustmentApproved && (
                          <button
                            onClick={() => handleApproveClick(row)}
                            className="p-1 text-green-600 hover:bg-green-50 rounded"
                            title="Approve"
                          >
                            ✅
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-6 py-4 border-t border-gray-200">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-700">
              Menampilkan {((currentPage - 1) * pageSize) + 1} sampai {Math.min(currentPage * pageSize, totalCount)} dari {totalCount} entries
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Previous
              </button>
              <span className="px-3 py-1">
                Page {currentPage} of {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 border border-gray-300 rounded disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>

        {/* Delete Dialog */}
        {deleteDialogOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Konfirmasi Hapus</h3>
              <p className="text-gray-600 mb-6">
                Apakah Anda yakin ingin menghapus stock opname dengan kode{" "}
                <span className="font-semibold">{itemToDelete?.code}</span>?
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={cancelDelete}
                  disabled={isDeleting}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  onClick={confirmDelete}
                  disabled={isDeleting}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {isDeleting && (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  )}
                  {isDeleting ? 'Menghapus...' : 'Hapus'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Approve Dialog */}
        {approveDialogOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Konfirmasi Approve</h3>
              <p className="text-gray-600 mb-6">
                Apakah Anda yakin ingin menyetujui stock opname dengan kode{" "}
                <span className="font-semibold">{itemToApprove?.code}</span>?
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={cancelApprove}
                  disabled={isApproving}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                >
                  Batal
                </button>
                <button
                  onClick={confirmApprove}
                  disabled={isApproving}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
                >
                  {isApproving && (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  )}
                  {isApproving ? 'Menyetujui...' : 'Setujui'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default StockOpnameListTable
