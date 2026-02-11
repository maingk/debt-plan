import client from './client'

export interface LoginData {
  username: string
  password: string
}

export interface RegisterData {
  email: string
  password: string
}

export interface User {
  id: number
  email: string
  email_verified: boolean
  created_at: string
}

export interface Token {
  access_token: string
  token_type: string
}

export const authApi = {
  login: async (data: LoginData): Promise<Token> => {
    const formData = new URLSearchParams()
    formData.append('username', data.username)
    formData.append('password', data.password)

    const response = await client.post('/auth/login', formData, {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    })
    return response.data
  },

  register: async (data: RegisterData): Promise<User> => {
    const response = await client.post('/auth/register', data)
    return response.data
  },

  me: async (): Promise<User> => {
    const response = await client.get('/auth/me')
    return response.data
  },
}
