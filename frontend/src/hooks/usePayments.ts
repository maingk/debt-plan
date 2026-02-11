import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { paymentsApi, ActualPayment, ActualPaymentCreate, PaymentStats } from '../api/payments'

export function usePayments(accountId?: number) {
  const queryClient = useQueryClient()

  const { data: payments = [], isLoading, error } = useQuery({
    queryKey: ['payments', accountId],
    queryFn: () => paymentsApi.list(accountId),
  })

  const createMutation = useMutation({
    mutationFn: paymentsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
      queryClient.invalidateQueries({ queryKey: ['paymentStats'] })
      queryClient.invalidateQueries({ queryKey: ['accounts'] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: paymentsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['payments'] })
      queryClient.invalidateQueries({ queryKey: ['paymentStats'] })
    },
  })

  return {
    payments,
    isLoading,
    error,
    createPayment: createMutation.mutateAsync,
    deletePayment: deleteMutation.mutateAsync,
    isCreating: createMutation.isPending,
    isDeleting: deleteMutation.isPending,
  }
}

export function usePaymentStats() {
  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['paymentStats'],
    queryFn: paymentsApi.getStats,
  })

  return {
    stats,
    isLoading,
    error,
  }
}
