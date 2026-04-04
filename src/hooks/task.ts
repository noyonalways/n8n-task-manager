import { useQueryClient } from "@tanstack/react-query"

import {
  tasksQueryKey,
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useTasksQuery,
  useUpdateTaskMutation,
} from "@/features/tasks/tasks.queries"
import { type Task, type TaskPriority, type TaskStatus } from "@/lib/tasks"

export type TaskQueryState = {
  data: Task[]
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  error: unknown
  refetch: () => Promise<unknown>
  refresh: () => Promise<void>
}

export type TaskMutationState<TInput, TResult> = {
  data: TResult | undefined
  error: unknown
  isPending: boolean
  isError: boolean
  mutate: (input: TInput) => void
  mutateAsync: (input: TInput) => Promise<TResult>
  reset: () => void
}

export function useTaskList(): TaskQueryState {
  const queryClient = useQueryClient()
  const query = useTasksQuery()

  return {
    data: query.data ?? [],
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    refresh: async () => {
      await queryClient.refetchQueries({ queryKey: tasksQueryKey, type: "active" })
    },
  }
}

export function useTaskCreate(): TaskMutationState<
  { name: string; priority: TaskPriority; status: TaskStatus },
  Task
> {
  const mutation = useCreateTaskMutation()

  return {
    data: mutation.data,
    error: mutation.error,
    isPending: mutation.isPending,
    isError: mutation.isError,
    mutate: mutation.mutate,
    mutateAsync: mutation.mutateAsync,
    reset: mutation.reset,
  }
}

export function useTaskUpdate(): TaskMutationState<
  { id: number; name: string; priority: TaskPriority; status: TaskStatus },
  Task
> {
  const mutation = useUpdateTaskMutation()

  return {
    data: mutation.data,
    error: mutation.error,
    isPending: mutation.isPending,
    isError: mutation.isError,
    mutate: mutation.mutate,
    mutateAsync: mutation.mutateAsync,
    reset: mutation.reset,
  }
}

export function useTaskDelete(): TaskMutationState<{ id: number }, void> {
  const mutation = useDeleteTaskMutation()

  return {
    data: mutation.data,
    error: mutation.error,
    isPending: mutation.isPending,
    isError: mutation.isError,
    mutate: mutation.mutate,
    mutateAsync: mutation.mutateAsync,
    reset: mutation.reset,
  }
}
