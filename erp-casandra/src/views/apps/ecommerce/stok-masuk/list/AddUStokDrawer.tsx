'use client'

// React Imports
import { useState, useEffect } from 'react'
import { v4 as uuidv4 } from 'uuid'
// MUI Imports
import {
  Button,
  TextField,
  MenuItem,
  Typography,
  Box,
  CircularProgress,
  Drawer,
  Divider,
  IconButton,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody
} from '@mui/material'
import Autocomplete from '@mui/material/Autocomplete'

// NextAuth
import { useSession } from 'next-auth/react'

// React Hook Form
import { useForm, Controller } from 'react-hook-form'

import ImportBarangDialog from './ImportBarangDialog'

type MasterOption = { id: string; name: string; code: string; price: number;fee: number; description: string }
type StockItem = {
  id: string
  code: string
  name: string
  price: number
  fee: number
  description: string
}

type StockInboundForm = {
  tanggal: string
  keterangan: string
  jenis_input: string
  supplier: string
  kode_barang: string
  nomor_faktur: string
}

type DetailKeranjang = {
  id: string
  kode_barang: string
  berat: number
  gambar?: File | null
  keterangan: string
  model: string
  barcode: string
  quantity: number
  price: number
  fee: number
}

const StockInboundPage = () => {
  const { data: session } = useSession()
  const userEmail = session?.user?.email

  const [jenisOptions, setJenisOptions] = useState<MasterOption[]>([])
  const [selectedJenis, setSelectedJenis] = useState<MasterOption | null>(null)
  const [supplierOptions, setSupplierOptions] = useState<MasterOption[]>([])
  const [barangOptions, setBarangOptions] = useState<StockItem[]>([])
  const [loadingBarang, setLoadingBarang] = useState(false)

  const [drawerOpen, setDrawerOpen] = useState(false)
  const [keranjang, setKeranjang] = useState<DetailKeranjang[]>([])
  const [editingItem, setEditingItem] = useState<DetailKeranjang | null>(null)
  const [importDialogOpen, setImportDialogOpen] = useState(false)

  const {
    control, handleSubmit, reset, 
  } = useForm<StockInboundForm>({
    defaultValues: {
      tanggal: new Date().toISOString().split('T')[0],
      keterangan: '',
      jenis_input: '',
      supplier: '',
      kode_barang: '',
      nomor_faktur: ''
    }
  })

  // Drawer form untuk detail barang
  const {
    control: controlDetail,
    handleSubmit: handleSubmitDetail,
    setValue,
    reset: resetDetail
  } = useForm<DetailKeranjang>({
    defaultValues: {
      id: '',
      kode_barang: '',
      berat: 0, 
      gambar: null,
      keterangan: '',
      model: '',
      barcode: '',
      quantity: 1,
      price: 0,
      fee: 0
    }
  })

  useEffect(() => {
    fetch('/api/apps/casandra/master/jenis-input-barang')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          setJenisOptions(data)
        } else if (Array.isArray(data.data)) {
          setJenisOptions(data.data)
        } else {
          console.error("Unexpected jenis-input-barang response:", data)
          setJenisOptions([])
        }
      })
  
    fetch('/api/apps/casandra/master/supplier')
      .then(r => r.json())
      .then(data => {
        if (Array.isArray(data)) {
          setSupplierOptions(data)
        } else if (Array.isArray(data.data)) {
          setSupplierOptions(data.data)
        } else {
          console.error("Unexpected supplier response:", data)
          setSupplierOptions([])
        }
      })
  }, [])

  // Fungsi untuk handle import items
  const handleImportItems = (importedItems: any[]) => {
    // Generate barcode untuk setiap item yang diimport
    const importWithBarcodes = async () => {
      const newItems = await Promise.all(
        importedItems.map(async (item) => {
          const newBarcode = await generateBarcode()
          return {
            ...item,
            id: uuidv4(),
            barcode: newBarcode,
            gambar: null
          }
        })
      )
      
      setKeranjang(prev => [...prev, ...newItems])
      alert(`Berhasil mengimport ${newItems.length} item ke keranjang`)
    }
    
    importWithBarcodes()
  }
  
  // Autocomplete fetch kode barang
  const fetchBarang = async (search: string) => {
    setLoadingBarang(true)
    try {
      const res = await fetch(`/api/apps/casandra/stock/list?search=${search}&page=1&limit=10`)
      const json = await res.json()
      setBarangOptions(json.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoadingBarang(false)
    }
  }

  // Fungsi untuk generate barcode baru
  const generateBarcode = async (): Promise<string> => {
    try {
      const res = await fetch("/api/apps/casandra/barcode/next")
      const json = await res.json()
      return json.barcode || `BC-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    } catch (err) {
      console.error("Gagal ambil barcode:", err)
      return `BC-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    }
  }

  // Fungsi untuk generate multiple barcodes
  const generateMultipleBarcodes = async (count: number): Promise<string[]> => {
    const barcodes: string[] = []
    for (let i = 0; i < count; i++) {
      const barcode = await generateBarcode()
      barcodes.push(barcode)
    }
    return barcodes
  }

  // Simpan form utama
  const onSubmit = async (data: StockInboundForm) => {
    const formData = new FormData()
  
    formData.append('tanggal', data.tanggal)
    formData.append('keterangan', data.keterangan)
    formData.append('jenis_input', data.jenis_input)
    formData.append('supplier', data.supplier)
    formData.append('nomor_faktur', data.nomor_faktur)
    formData.append('created_by_email', userEmail || '')
  
    // Simpan keranjang tanpa gambar dulu
    const keranjangData = keranjang.map(k => ({
      id: k.id,
      kode_barang: k.kode_barang,
      berat: k.berat,
      keterangan: k.keterangan,
      model: k.model,
      barcode: k.barcode,
      quantity: k.quantity,
      fee: k.fee,
      price: k.price,
    }))
    formData.append('keranjang', JSON.stringify(keranjangData))
  
    // Simpan file gambar per item (optional)
    keranjang.forEach((item, i) => {
      if (item.gambar) {
        formData.append(`gambar_${i}`, item.gambar)
      }
    })
  
    const res = await fetch('/api/apps/casandra/stock-inbound', {
      method: 'POST',
      body: formData
    })
  
    const json = await res.json()
    console.log('Response API:', json)
    alert('Data berhasil disimpan!')
    setKeranjang([]);
    setSelectedJenis(null);
    setDrawerOpen(false);
    setSupplierOptions([]);
    reset();
  }
  

  // Simpan detail keranjang - REVISI BAGIAN INI
  const onSubmitDetail = async (data: DetailKeranjang) => {
    if (editingItem) {
      // Mode edit - tidak generate barcode baru
      setKeranjang(prev =>
        prev.map(item =>
          item.id === editingItem.id ? { ...item, ...data } : item
        )
      )
    } else {
      // Mode tambah baru
      const quantity = parseInt(data.quantity.toString()) || 1
      
      if (quantity > 1) {
        // Jika quantity lebih dari 1, generate barcode untuk setiap item
        const barcodes = await generateMultipleBarcodes(quantity)
        
        const newItems = barcodes.map((barcode, index) => ({
          id:data.id,
          kode_barang: data.kode_barang,
          berat: data.berat,
          gambar: data.gambar,
          keterangan: data.keterangan,
          model: data.model,
          barcode: barcode,
          quantity: 1, // Setiap item memiliki quantity 1
          fee: selectedJenis?.fee || 0,
          price: selectedJenis?.price || 0
        }))
        
        setKeranjang(prev => [...prev, ...newItems])
      } else {
        // Jika quantity = 1, gunakan barcode yang sudah digenerate
        const newBarcode = data.barcode || await generateBarcode()
        const newItem = {
          id: uuidv4(),
          ...data,
          barcode: newBarcode,
          quantity: 1,
          fee: selectedJenis?.fee || 0,
          price: selectedJenis?.price || 0
        }
        setKeranjang(prev => [...prev, newItem])
      }
    }
  
    resetDetail()
    setEditingItem(null)
    setDrawerOpen(false)
  }

  // Edit detail
  const handleEditDetail = (item: DetailKeranjang) => {
    setEditingItem(item)
    // Isi form dengan data item yang akan diedit
    Object.keys(item).forEach(key => {
      setValue(key as any, item[key as keyof DetailKeranjang])
    })
    setDrawerOpen(true)
  }

  // Hapus detail
  const handleDeleteDetail = (id: string) => {
    setKeranjang(prev => prev.filter(item => item.id !== id))
  }

  // Hapus semua item dengan kode barang yang sama
  const handleDeleteAllByKodeBarang = (kodeBarang: string) => {
    setKeranjang(prev => prev.filter(item => item.kode_barang !== kodeBarang))
  }

  return (
    <Box sx={{ p: 4 }}>
      <Typography variant='h4' gutterBottom>
        Form Input Stok Masuk
      </Typography>

      <form onSubmit={handleSubmit(onSubmit)}>
        <Box sx={{ flexGrow: 1 }}>
          {/* 2 kolom x 3 baris */}
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
              gap: 3
            }}
          >
            {/* Tanggal */}
            <Controller
              name='tanggal'
              control={control}
              render={({ field }) => (
                <TextField {...field} type='date' label='Tanggal' InputLabelProps={{ shrink: true }} fullWidth />
              )}
            />
            {/* Jenis Input */}
              <Controller
                name='jenis_input'
                control={control}
                render={({ field }) => (
                  <TextField
                    {...field}
                    select
                    label='Jenis Input Barang'
                    fullWidth
                    onChange={(e) => {
                      const selectedId = e.target.value
                      field.onChange(selectedId)
                      const selectedOption = jenisOptions.find(opt => opt.id === selectedId) || null
                      setSelectedJenis(selectedOption)
                    }}
                  >
                    <MenuItem value=''>Pilih Jenis Input</MenuItem>
                    {jenisOptions.map(opt => (
                      <MenuItem key={opt.id} value={opt.id}>
                        {opt.code} - {opt.name}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              />

           {/* Keterangan */}
          <Controller
            name='keterangan'
            control={control}
            render={({ field }) => (
              <TextField 
                {...field} 
                label='Keterangan' 
                fullWidth 
                value={selectedJenis?.description || field.value}
                onChange={field.onChange}
              />
            )}
          />

            {/* Supplier */}
            <Controller
              name='supplier'
              control={control}
              render={({ field }) => (
                <TextField {...field} select label='Supplier' fullWidth>
                  <MenuItem value=''>Pilih Supplier</MenuItem>
                  {supplierOptions.map(opt => (
                    <MenuItem key={opt.id} value={opt.id}>
                      {opt.name}
                    </MenuItem>
                  ))}
                </TextField>
              )}
            />
          </Box>

          {/* Button Tambah Keranjang & Submit */}
          <Box sx={{ mt: 4, display: 'flex', gap: 2 }}>
            <Button
              variant='outlined'
              onClick={() => {
                resetDetail()
                setEditingItem(null)
                setDrawerOpen(true)
              }}
            >
              + Tambah ke Keranjang
            </Button>

            <Button
                variant='outlined'
                onClick={() => setImportDialogOpen(true)}
              >
                + Import Barang
              </Button>
          </Box>
        </Box>

        {/* Tabel Keranjang */}
        <Box sx={{ mt: 4 }}>
          <Typography variant='h6' gutterBottom>
            Data Barang ({keranjang.length} item)
          </Typography>

          {keranjang.length === 0 ? (
            <Typography variant='body2' align='center'>
              Belum ada barang di keranjang
            </Typography>
          ) : (
            <>
              {/* Summary by Kode Barang */}
              <Box sx={{ mb: 3, p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
                <Typography variant='subtitle1' gutterBottom>
                  Ringkasan per Kode Barang:
                </Typography>
                {Array.from(new Set(keranjang.map(item => item.kode_barang))).map(kode => {
                  const itemsWithSameKode = keranjang.filter(item => item.kode_barang === kode)
                  const totalQuantity = itemsWithSameKode.length
                  
                  return (
                    <Box key={kode} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                      <Typography variant='body2'>
                        {kode}: {totalQuantity} item
                      </Typography>
                      <Button 
                        size='small' 
                        color='error' 
                        onClick={() => handleDeleteAllByKodeBarang(kode)}
                      >
                        Hapus Semua
                      </Button>
                    </Box>
                  )
                })}
              </Box>

              {/* Detail Items */}
              <Box
                component='table'
                sx={{
                  width: '100%',
                  borderCollapse: 'collapse',
                  '& th, & td': { border: '1px solid #ddd', padding: 1, textAlign: 'center' },
                  '& th': { backgroundColor: '#f5f5f5' }
                }}
              >
                <thead>
                  <tr>
                    <th>No</th>
                    <th>Kode Barang</th>
                    <th>Berat (gram)</th>
                    <th>Barcode</th>
                    <th>Gambar</th>
                    <th>Keterangan</th>
                    <th>Model</th>
                    <th>Harga</th>
                    <th>Ongkos</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {keranjang.map((item, index) => (
                    <tr key={item.id}>
                      <td>{index + 1}</td>
                      <td>{item.kode_barang}</td>
                      <td>{item.berat}</td>
                      <td>{item.barcode}</td>
                      <td>
                        {item.gambar ? (
                          <img
                            src={URL.createObjectURL(item.gambar)}
                            alt='thumb'
                            style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 4 }}
                          />
                        ) : (
                          '-'
                        )}
                      </td>
                      <td>{item.keterangan}</td>
                      <td>{item.model}</td>
                      <td>{selectedJenis?.price || 0}</td>
                      <td>{selectedJenis?.fee || 0}</td>
                      <td>
                        <Button size='small' onClick={() => handleEditDetail(item)}>Edit</Button>
                        <Button size='small' color='error' onClick={() => handleDeleteDetail(item.id)}>
                          Hapus
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Box>
            </>
          )}
        </Box>

        <Box sx={{ mt: 4, display: 'flex', gap: 2 }}>
          <Button type='submit' variant='contained'>
            Simpan Stok Masuk
          </Button>
          <Button type='reset' variant='contained' color="error">
            Batal
          </Button>
        </Box>
      </form>

      {/* === Drawer untuk detail barang === */}
      <Drawer
        anchor="right"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        sx={{ "& .MuiDrawer-paper": { width: { xs: 300, sm: 400 } } }}
      >
        <div className="flex items-center justify-between plb-5 pli-6">
          <Typography variant="h6">
            {editingItem ? "Edit Detail Barang" : "Tambah Detail Barang"}
          </Typography>
          <IconButton onClick={() => setDrawerOpen(false)}>
            <i className="tabler-x text-2xl" />
          </IconButton>
        </div>
        <Divider />

        <Box sx={{ p: 3 }} className="flex flex-col gap-4">
          <form onSubmit={handleSubmitDetail(onSubmitDetail)} className="flex flex-col gap-4">
          <Controller name="id" control={controlDetail} render={({ field }) => <input type="hidden" {...field} />} />
            {/* Autocomplete Kode Barang */}
            <Controller
              name="kode_barang"
              control={controlDetail}
              render={({ field }) => (
                <Autocomplete
                  options={barangOptions}
                  getOptionLabel={(option: StockItem) => `${option.code}`}
                  loading={loadingBarang}
                  onInputChange={(e, value) => {
                    if (value && value.length >= 2) fetchBarang(value)
                  }}
                  value={barangOptions.find(opt => opt.code === field.value) || null}
                  onChange={async (e, value) => {
                    const newKodeBarang = value ? value.code : ""
                    field.onChange(newKodeBarang)
                  
                    if (value) {
                      setValue("berat", value.berat)
                      setValue("id", value.id)
                      // Hanya generate barcode jika bukan mode edit
                      if (!editingItem) {
                        const newBarcode = await generateBarcode()
                        setValue("barcode", newBarcode)
                      }
                    } else {
                      setValue("berat", 0)
                      setValue("barcode", "")
                    }
                  }}
                  renderInput={(params) => (
                    <TextField {...params} label="Kode Barang" fullWidth />
                  )}
                />
              )}
            />

            {/* Barcode (readonly) */}
            <Controller
              name="barcode"
              control={controlDetail}
              render={({ field }) => (
                <TextField
                  {...field}
                  label="Barcode"
                  fullWidth
                  InputProps={{ readOnly: !!editingItem }}
                  helperText={editingItem ? "Barcode tidak dapat diubah" : "Barcode otomatis digenerate"}
                />
              )}
            />

            {/* Berat */}
            <Controller
              name="berat"
              control={controlDetail}
              render={({ field }) => (
              <TextField
                {...field}
                label="Berat Barang (gram)"
                fullWidth
                InputProps={{ readOnly: true }}
              />
              )}
            />

            {/* Quantity - Hanya untuk barang baru, tidak untuk edit */}
            {!editingItem && (
              <Controller
                name="quantity"
                control={controlDetail}
                render={({ field }) => (
                  <TextField
                    {...field}
                    type="number"
                    label="Jumlah Barang"
                    fullWidth
                    value={field.value || 1}
                    onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                    helperText="Setiap barang akan memiliki barcode unik"
                  />
                )}
              />
            )}

            {/* Upload File */}
            <Controller
              name="gambar"
              control={controlDetail}
              render={({ field }) => (
                <Box>
                  <TextField
                    type="file"
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    inputProps={{ accept: "image/*" }}
                    onChange={(e) => field.onChange(e.target.files?.[0] || null)}
                  />

                  {field.value && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="body2" gutterBottom>
                        Preview Gambar:
                      </Typography>
                      <img
                        src={URL.createObjectURL(field.value)}
                        alt="Preview"
                        style={{
                          width: "100%",
                          maxHeight: 200,
                          objectFit: "contain",
                          borderRadius: 8,
                          border: "1px solid #ddd",
                        }}
                      />
                    </Box>
                  )}
                </Box>
              )}
            />

            {/* Keterangan */}
            <Controller
              name="keterangan"
              control={controlDetail}
              render={({ field }) => <TextField {...field} label="Keterangan" fullWidth />}
            />

            {/* Model */}
            <Controller
              name="model"
              control={controlDetail}
              render={({ field }) => <TextField {...field} label="Model" fullWidth />}
            />

            <Button type="submit" variant="contained">
              {editingItem ? "Update" : "Simpan ke Keranjang"}
            </Button>
          </form>
        </Box>
      </Drawer>
      <ImportBarangDialog
        open={importDialogOpen}
        onClose={() => setImportDialogOpen(false)}
        onImport={handleImportItems}
      />
    </Box>
  )
}

export default StockInboundPage
