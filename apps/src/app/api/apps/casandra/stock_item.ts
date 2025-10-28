// utils/api/stock.ts
export const getNextStockCode = async (itemTypeCode: string): Promise<string> => {
    // Implementasi untuk mendapatkan kode berikutnya dari database
    // Contoh: Hitung jumlah item dengan prefix yang sama, lalu generate kode baru
    const response = await fetch(`/api/stock/next-code?prefix=${itemTypeCode}`)
    const data = await response.json()
    return data.code
  }
  
  export const createStockItem = async (stockItem: {
    code: string
    item_type_id: string
    kadar_id: string
    image_path_url: string | null
    berat: number
    created_by_id: string
  }) => {
    const response = await fetch('/api/stock', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(stockItem),
    })
    
    if (!response.ok) {
      throw new Error('Failed to create stock item')
    }
    
    return response.json()
  }
