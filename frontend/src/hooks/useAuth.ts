import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { authApi, User, LoginData, RegisterData } from '../api/auth'

export function useAuth() {
  const queryClient = useQueryClient()
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('token'))

  const { data: user, isLoading, refetch } = useQuery({
    queryKey: ['user'],
    queryFn: authApi.me,
    enabled: !!token,
    retry: false,
    staleTime: 1000 * 60 * 5, // 5 minutes
  })

  const loginMutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: async (data) => {
      // Store token first
      localStorage.setItem('token', data.access_token)
      setToken(data.access_token)

      // Wait a tick for localStorage to be readable by axios interceptor
      await new Promise(resolve => setTimeout(resolve, 50))

      // Then refetch user data
      await refetch()
    },
  })

  const registerMutation = useMutation({
    mutationFn: authApi.register,
  })

  const logout = useCallback(() => {
    localStorage.removeItem('token')
    setToken(null)
    queryClient.clear()
  }, [queryClient])

  const login = useCallback(async (data: LoginData) => {
    return loginMutation.mutateAsync(data)
  }, [loginMutation])

  const register = useCallback(async (data: RegisterData) => {
    return registerMutation.mutateAsync(data)
  }, [registerMutation])

  return {
    user,
    isAuthenticated: !!token && !!user,
    isLoading: isLoading || loginMutation.isPending,
    login,
    register,
    logout,
    loginError: loginMutation.error,
    registerError: registerMutation.error,
    isLoginLoading: loginMutation.isPending,
    isRegisterLoading: registerMutation.isPending,
  }
}
