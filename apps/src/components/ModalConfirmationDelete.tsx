// Import tambahan yang diperlukan
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogTitle from '@mui/material/DialogTitle'

// Di dalam return component, tambahkan:
<Dialog
  open={deleteDialogOpen}
  onClose={() => !isDeleting && setDeleteDialogOpen(false)}
  aria-labelledby="delete-dialog-title"
>
  <DialogTitle id="delete-dialog-title">
    Konfirmasi Hapus
  </DialogTitle>
  <DialogContent>
    <DialogContentText>
      Apakah Anda yakin ingin menghapus item dengan kode <strong>{itemToDelete?.code}</strong>?
      Tindakan ini tidak dapat dibatalkan.
    </DialogContentText>
  </DialogContent>
  <DialogActions>
    <Button 
      onClick={() => setDeleteDialogOpen(false)} 
      disabled={isDeleting}
      variant='tonal'
    >
      Batal
    </Button>
    <Button 
      onClick={confirmDelete} 
      disabled={isDeleting}
      color='error'
      variant='contained'
      startIcon={isDeleting ? <CircularProgress size={16} /> : null}
    >
      {isDeleting ? 'Menghapus...' : 'Hapus'}
    </Button>
  </DialogActions>
</Dialog>
