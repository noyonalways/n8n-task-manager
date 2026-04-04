import { getEnv } from "@/config/env"
import { http } from "@/lib/http"
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/tasks"

type TaskDto = {
  id: number
  name: string
  status: string
  priority: string
  createdAt: string
  updatedAt: string
}

type CreateTaskInput = {
  name: string
  priority: TaskPriority
  status: TaskStatus
}

type UpdateTaskInput = {
  id: number
  name: string
  priority: TaskPriority
  status: TaskStatus
}

const env = getEnv()

function normalizeStatus(value: string): TaskStatus {
  if (TASK_STATUSES.includes(value as TaskStatus)) {
    return value as TaskStatus
  }
  return "todo"
}

function normalizePriority(value: string): TaskPriority {
  if (TASK_PRIORITIES.includes(value as TaskPriority)) {
    return value as TaskPriority
  }
  return "medium"
}

function normalizeTask(dto: TaskDto): Task {
  return {
    id: dto.id,
    name: dto.name ?? "",
    status: normalizeStatus(dto.status ?? "todo"),
    priority: normalizePriority(dto.priority ?? "medium"),
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  }
}

export async function fetchTasks(): Promise<Task[]> {
  const response = await http.get<TaskDto[]>(env.tasksPath)
  return response.data.map(normalizeTask)
}

export async function createTaskApi(input: CreateTaskInput): Promise<Task> {
  const response = await http.post<TaskDto>(env.tasksPath, {
    name: input.name,
    status: input.status,
    prority: input.priority,
  })

  return normalizeTask(response.data)
}

export async function updateTaskApi(input: UpdateTaskInput): Promise<Task> {
  const response = await http.patch<TaskDto>(`${env.tasksPatchPath}/${input.id}`, {
    name: input.name,
    status: input.status,
    priority: input.priority,
  })

  return normalizeTask(response.data)
}

export async function deleteTaskApi(id: number): Promise<void> {
  await http.delete(`${env.tasksDeletePath}/${id}`)
}
