export const TASK_STATUSES = ["todo", "in-progress", "completed"] as const
export const TASK_PRIORITIES = ["low", "medium", "high"] as const

export type TaskStatus = (typeof TASK_STATUSES)[number]
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export type Task = {
  id: number
  name: string
  status: TaskStatus
  priority: TaskPriority
  createdAt: string
  updatedAt: string
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "Todo",
  "in-progress": "In Progress",
  completed: "Completed",
}

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
}

export function createTask(input: {
  name: string
  priority: TaskPriority
  status?: TaskStatus
}): Task {
  const now = new Date().toISOString()
  const tempId = -(Date.now() + Math.floor(Math.random() * 1000))

  return {
    id: tempId,
    name: input.name.trim(),
    priority: input.priority,
    status: input.status ?? "todo",
    createdAt: now,
    updatedAt: now,
  }
}

export const sampleTasks: Task[] = [
  createTask({
    name: "Set up n8n webhook workflow",
    priority: "high",
    status: "todo",
  }),
  createTask({
    name: "Draft API schema for task payload",
    priority: "medium",
    status: "in-progress",
  }),
  createTask({
    name: "Bootstrap task board UI",
    priority: "low",
    status: "completed",
  }),
]
