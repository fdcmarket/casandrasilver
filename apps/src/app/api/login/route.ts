// Next Imports
import { NextResponse } from 'next/server'

// Import functions from userData
import { loginUser } from './users'

export async function POST(req: Request) {
  try {
    // Vars
    const { email, password } = await req.json()

    if (!email || !password) {
      return NextResponse.json(
        {
          message: ['Email and password are required']
        },
        {
          status: 400,
          statusText: 'Bad Request'
        }
      )
    }

    // Login user dengan database
    const result = await loginUser(email, password)

    if (result.success) {
      console.log('auth');
      console.table(result.user)
      return NextResponse.json(result.user)
    } else {
      // We return 401 status code and error message if user is not found or password invalid
      return NextResponse.json(
        {
          message: [result.message || 'Email or Password is invalid']
        },
        {
          status: 401,
          statusText: 'Unauthorized Access'
        }
      )
    }
  } catch (error) {
    console.error('Login error:', error)
    
    return NextResponse.json(
      {
        message: ['Internal server error']
      },
      {
        status: 500,
        statusText: 'Internal Server Error'
      }
    )
  }
}
