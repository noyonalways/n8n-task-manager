import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  createTaskApi,
  deleteTaskApi,
  fetchTasks,
  updateTaskApi,
} from "@/features/tasks/tasks.api"
import { type Task, type TaskPriority, type TaskStatus } from "@/lib/tasks"

export const tasksQueryKey = ["tasks"] as const

export function useTasksQuery() {
  return useQuery({
    queryKey: tasksQueryKey,
    queryFn: fetchTasks,
  })
}

export function useCreateTaskMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: { name: string; priority: TaskPriority; status: TaskStatus }) =>
      createTaskApi(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: tasksQueryKey })
      const previous = queryClient.getQueryData<Task[]>(tasksQueryKey)
      const now = new Date().toISOString()
      const tempId = -(Date.now() + Math.floor(Math.random() * 1000))

      const optimistic: Task = {
        id: tempId,
        name: input.name,
        priority: input.priority,
        status: input.status,
        createdAt: now,
        updatedAt: now,
      }

      queryClient.setQueryData<Task[]>(tasksQueryKey, (current) => [
        optimistic,
        ...(current ?? []),
      ])

      return { previous, tempId }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(tasksQueryKey, context.previous)
      }
    },
    onSuccess: (created, _variables, context) => {
      queryClient.setQueryData<Task[]>(tasksQueryKey, (current) => {
        const list = current ?? []
        if (!context) {
          return [created, ...list]
        }
        return list.map((task) => (task.id === context.tempId ? created : task))
      })
    },
    onSettled: () => {
      return queryClient.invalidateQueries({
        queryKey: tasksQueryKey,
        refetchType: "none",
      })
    },
  })
}

export function useUpdateTaskMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: { id: number; name: string; priority: TaskPriority; status: TaskStatus }) =>
      updateTaskApi(input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: tasksQueryKey })
      const previous = queryClient.getQueryData<Task[]>(tasksQueryKey)
      const now = new Date().toISOString()

      queryClient.setQueryData<Task[]>(tasksQueryKey, (current) => {
        const list = current ?? []
        return list.map((task) =>
          task.id === input.id
            ? {
                ...task,
                name: input.name,
                priority: input.priority,
                status: input.status,
                updatedAt: now,
              }
            : task
        )
      })

      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(tasksQueryKey, context.previous)
      }
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<Task[]>(tasksQueryKey, (current) => {
        const list = current ?? []
        return list.map((task) => (task.id === updated.id ? updated : task))
      })
    },
    onSettled: () => {
      return queryClient.invalidateQueries({
        queryKey: tasksQueryKey,
        refetchType: "none",
      })
    },
  })
}

export function useDeleteTaskMutation() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: { id: number }) => deleteTaskApi(input.id),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: tasksQueryKey })
      const previous = queryClient.getQueryData<Task[]>(tasksQueryKey)

      queryClient.setQueryData<Task[]>(tasksQueryKey, (current) =>
        (current ?? []).filter((task) => task.id !== input.id)
      )

      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData(tasksQueryKey, context.previous)
      }
    },
    onSettled: () => {
      return queryClient.invalidateQueries({
        queryKey: tasksQueryKey,
        refetchType: "none",
      })
    },
  })
}
