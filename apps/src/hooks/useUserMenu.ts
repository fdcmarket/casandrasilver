import { useState, useEffect } from 'react'

interface MenuItem {
  href: string
  label: string
  icon: string
  roles: string[]
}

interface MenuSection {
  label: string
  icon?: string
  items: MenuItem[]
}

interface UserMenuData {
  user: {
    id: string
    name: string | null
    email: string | null
    role: string
  }
  menus: {
    [key: string]: MenuSection
  }
}

export const useUserMenu = (userId: string) => {
  const [data, setData] = useState<UserMenuData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchUserMenu = async () => {
      if (!userId) {
        setError('User ID is required')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        const response = await fetch(`/api/apps/casandra/user/menu?userId=${userId}`)
        const result = await response.json()

        if (result.success) {
          setData(result.data)
        } else {
          setError(result.error || 'Failed to fetch user menu')
        }
      } catch (err) {
        setError('Network error occurred')
      } finally {
        setLoading(false)
      }
    }

    fetchUserMenu()
  }, [userId])

  return { data, loading, error }
}
