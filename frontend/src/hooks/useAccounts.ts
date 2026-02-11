import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { accountsApi, Account, AccountCreate } from '../api/accounts'

export function useAccounts() {
  const queryClient = useQueryClient()

  const { data: accounts = [], isLoading, error } = useQuery({
    queryKey: ['accounts'],
    queryFn: accountsApi.list,
  })

  const createMutation = useMutation({
    mutationFn: accountsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<AccountCreate> }) =>
      accountsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: accountsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })

  const uploadMutation = useMutation({
    mutationFn: accountsApi.uploadExcel,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })

  // Calculate summary stats
  const totalDebt = accounts.reduce(
    (sum, acc) => sum + parseFloat(acc.total_balance),
    0
  )

  const totalMinimum = accounts.reduce(
    (sum, acc) => sum + parseFloat(acc.calculated_minimum),
    0
  )

  return {
    accounts,
    isLoading,
    error,
    totalDebt,
    totalMinimum,
    createAccount: createMutation.mutateAsync,
    updateAccount: updateMutation.mutateAsync,
    deleteAccount: deleteMutation.mutateAsync,
    uploadExcel: uploadMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isUploading: uploadMutation.isPending,
  }
}
