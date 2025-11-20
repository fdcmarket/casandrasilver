import { useState } from 'react'

export function useImport() {
  const [isLoading, setIsLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [result, setResult] = useState<any>(null)

  const importCustomers = async (file: File) => {
    setIsLoading(true)
    setProgress(0)
    setResult(null)

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch('/api/import/customer', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json()
      setResult(data)

      if (!response.ok) {
        throw new Error(data.error || 'Import failed')
      }

      return data
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Import failed'
      setResult({ success: false, error: errorMessage })
      throw error
    } finally {
      setIsLoading(false)
      setProgress(100)
    }
  }

  return {
    importCustomers,
    isLoading,
    progress,
    result,
    reset: () => {
      setResult(null)
      setProgress(0)
    }
  }
}