// MUI Imports
import Pagination from '@mui/material/Pagination'
import CircularProgress from '@mui/material/CircularProgress' // Import CircularProgress
import Typography from '@mui/material/Typography'
import Box from '@mui/material/Box'

// Third Party Imports
import type { useReactTable } from '@tanstack/react-table'

interface TablePaginationComponentProps {
  table: ReturnType<typeof useReactTable>
  totalCount: number
  pageSize: number
  currentPage: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
  isLoading?: boolean
}

const TablePaginationComponent = ({ 
  table, 
  totalCount, 
  pageSize, 
  currentPage, 
  onPageChange, 
  onPageSizeChange,
  isLoading = false
}: TablePaginationComponentProps) => {
  const totalPages = Math.ceil(totalCount / pageSize)
  const startItem = (currentPage - 1) * pageSize + 1
  const endItem = Math.min(currentPage * pageSize, totalCount)

  const handlePageChange = (page: number) => {
    onPageChange(page) // Ini akan memicu fetchData di parent component
  }

  return (
    <div className='flex justify-between items-center flex-wrap pli-6 border-bs bs-auto plb-[12.5px] gap-2'>
      <Box className='flex items-center gap-4'>
        <Typography color='text.disabled'>
          {`Menampilkan ${startItem} sampai ${endItem} dari ${totalCount} entri`}
        </Typography>
      </Box>
      
      <Box className='flex items-center gap-2'>
        {isLoading && (
          <Box className='mr-2'>
            <CircularProgress size={20} />
          </Box>
        )}
        <Pagination
          shape='rounded'
          color='primary'
          variant='tonal'
          count={totalPages}
          page={currentPage}
          onChange={(_, page) => handlePageChange(page)}
          showFirstButton
          showLastButton
          disabled={isLoading}
        />
      </Box>
    </div>
  )
}

export default TablePaginationComponent
