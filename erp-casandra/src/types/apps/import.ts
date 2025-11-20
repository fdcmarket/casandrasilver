export type ImportCustomerRequest = {
    file: File
  }
  
  export type ImportCustomerResponse = {
    success: boolean
    message?: string
    error?: string
    data?: {
      success: number
      failed: number
      errors: string[]
      details: Array<{
        row: number
        action: 'created' | 'updated'
        name: string
        phone: string
      }>
    }
  }
  
  export type ImportTemplate = {
    id: string
    name: string
    description: string
    module: string
    headers: string[]
    sampleFile?: string
  }