import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// ** User data type sesuai dengan schema database
export type UserTable = {
  id: string
  name: string | null
  email: string | null
  emailVerified: Date | null
  image: string | null
  password: string | null
  roleId: string | null
  role?: {
    id: string
    name: string
  }
}

// ** Data untuk authentication
export type AuthUser = {
  id: string
  name: string
  email: string
  image: string | null
  role: string | null
  roleId: string | null
}

// ** Fungsi untuk mendapatkan user by email (untuk login)
export async function getUserByEmail(email: string): Promise<UserTable | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        role: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    return user
  } catch (error) {
    console.error('Error getting user by email:', error)
    return null
  }
}

// ** Fungsi untuk mendapatkan user by id
export async function getUserById(id: string): Promise<UserTable | null> {
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        role: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    return user
  } catch (error) {
    console.error('Error getting user by id:', error)
    return null
  }
}

// ** Fungsi untuk verify password
export async function verifyPassword(plainPassword: string, hashedPassword: string): Promise<boolean> {
  return await bcrypt.compare(plainPassword, hashedPassword)
}

// ** Fungsi untuk login user
export async function loginUser(email: string, password: string) {
  try {
    // 1. Cari user by email
    const user = await getUserByEmail(email)
    
    if (!user) {
      return { success: false, message: 'User not found' }
    }

    if (!user.password) {
      return { success: false, message: 'Invalid user credentials' }
    }

    // 2. Verify password
    const isPasswordValid = await verifyPassword(password, user.password)
    
    if (!isPasswordValid) {
      return { success: false, message: 'Invalid password' }
    }

    // 3. Return user data (tanpa password)
    const userWithoutPassword: AuthUser = {
      id: user.id,
      name: user.name || '',
      email: user.email || '',
      image: user.image,
      role: user.role?.name || null,
      roleId: user.role?.id || null
    }
    
    return {
      success: true,
      user: userWithoutPassword
    }

  } catch (error) {
    console.error('Login error:', error)
    return { success: false, message: 'Login failed' }
  }
}

// ** Fungsi untuk mendapatkan semua users (jika diperlukan)
export async function getAllUsers(): Promise<UserTable[]> {
  try {
    const users = await prisma.user.findMany({
      include: {
        role: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: {
        name: 'asc'
      }
    })

    return users
  } catch (error) {
    console.error('Error getting all users:', error)
    return []
  }
}

// ** Fungsi untuk update user data
export async function updateUser(id: string, data: Partial<UserTable>) {
  try {
    const user = await prisma.user.update({
      where: { id },
      data: {
        name: data.name,
        email: data.email,
        image: data.image,
        roleId: data.roleId
      },
      include: {
        role: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    return user
  } catch (error) {
    console.error('Error updating user:', error)
    return null
  }
}

// ** Contoh data user untuk development (jika diperlukan)
// HATI-HATI: Jangan gunakan di production!
export const demoUsers: AuthUser[] = [
  {
    id: '1',
    name: 'John Doe',
    email: 'admin@erp.com',
    image: '/images/avatars/1.png',
    role: 'admin',
    roleId: '1'
  },
  {
    id: '2',
    name: 'Jane Smith',
    email: 'operator@erp.com',
    image: '/images/avatars/2.png',
    role: 'operator',
    roleId: '2'
  }
]

export default {
  getUserByEmail,
  getUserById,
  verifyPassword,
  loginUser,
  getAllUsers,
  updateUser
}
