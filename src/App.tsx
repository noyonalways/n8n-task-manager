import {
  closestCenter,
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core"
import { CSS } from "@dnd-kit/utilities"
import { useQueryClient } from "@tanstack/react-query"
import {
  CalendarDots,
  CheckCircle,
  Circle,
  ClockCountdown,
  DotsSixVertical,
  FlagPennant,
  Kanban,
  MoonStars,
  PencilSimpleLine,
  Plus,
  SunDim,
  Trash,
} from "@phosphor-icons/react"
import { useMemo, useState } from "react"
import type { CSSProperties, FormEvent, ReactNode } from "react"

import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { tasksQueryKey } from "@/features/tasks/tasks.queries"
import {
  useTaskCreate,
  useTaskDelete,
  useTaskList,
  useTaskUpdate,
} from "@/hooks/task"
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/tasks"

const timestampFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
})

type TaskDraft = Pick<Task, "name" | "priority" | "status">

type StatusColumnProps = {
  status: TaskStatus
  tasks: Task[]
  children: ReactNode
  footer: ReactNode
}

type TaskCardProps = {
  task: Task
  isEditing: boolean
  isActiveDrag: boolean
  onEdit: (task: Task) => void
  onDelete: (taskId: number) => void
  renderEditForm: (task: Task) => ReactNode
}

function formatTimestamp(value: string) {
  return timestampFormatter.format(new Date(value))
}

function getPriorityBadgeClass(priority: TaskPriority) {
  if (priority === "high") {
    return "bg-red-500/15 text-red-700 dark:text-red-300"
  }
  if (priority === "medium") {
    return "bg-amber-500/15 text-amber-700 dark:text-amber-300"
  }
  return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
}

function getLaneClass(status: TaskStatus) {
  if (status === "todo") {
    return "border-sky-200/70 bg-sky-50/70 dark:border-sky-500/30 dark:bg-sky-500/10"
  }
  if (status === "in-progress") {
    return "border-violet-200/70 bg-violet-50/70 dark:border-violet-500/30 dark:bg-violet-500/10"
  }
  return "border-emerald-200/70 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10"
}

function getStatusIconNode(status: TaskStatus, className: string) {
  if (status === "todo") {
    return <Circle className={className} weight="duotone" />
  }
  if (status === "in-progress") {
    return <ClockCountdown className={className} weight="duotone" />
  }
  return <CheckCircle className={className} weight="duotone" />
}

function StatusColumn({ status, tasks, children, footer }: StatusColumnProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: status,
  })

  return (
    <div
      ref={setNodeRef}
      className={`flex h-full snap-start flex-col rounded-3xl border p-3 shadow-sm transition sm:p-4 ${getLaneClass(status)} ${isOver ? "ring-2 ring-primary/40" : ""}`}
    >
      <div className="mb-3 flex items-center justify-between border-b border-black/5 pb-2 dark:border-white/10">
        <h2 className="flex items-center gap-2 text-sm font-semibold sm:text-base">
          {getStatusIconNode(status, "size-4")}
          {STATUS_LABELS[status]}
        </h2>
        <span className="rounded-full bg-background/80 px-2 py-1 text-xs text-muted-foreground">
          {tasks.length}
        </span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="space-y-2.5">
          {children}
          {tasks.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border/60 bg-background/80 p-3 text-xs text-muted-foreground">
              Drop tasks here.
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-3 border-t border-black/5 pt-2 dark:border-white/10">
        {footer}
      </div>
    </div>
  )
}

function TaskCard({
  task,
  isEditing,
  isActiveDrag,
  onEdit,
  onDelete,
  renderEditForm,
}: TaskCardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id,
      data: {
        type: "task",
        taskId: task.id,
      },
      disabled: isEditing,
    })

  const dragStyle: CSSProperties = {
    transform: CSS.Translate.toString(transform),
  }

  if (isEditing) {
    return (
      <article className="rounded-2xl border border-border/70 bg-background p-3 shadow-xs">
        {renderEditForm(task)}
      </article>
    )
  }

  return (
    <article
      ref={setNodeRef}
      style={dragStyle}
      className={`rounded-2xl border bg-background p-3 shadow-xs transition ${isDragging || isActiveDrag ? "border-primary/60 opacity-60 shadow-lg" : "border-border/70"}`}
    >
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <p className="line-clamp-2 text-sm font-semibold">{task.name}</p>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${getPriorityBadgeClass(task.priority)}`}
          >
            <FlagPennant className="size-3.5" weight="fill" />
            {PRIORITY_LABELS[task.priority]}
          </span>
        </div>
        <div className="space-y-1 text-xs text-muted-foreground">
          <p className="flex items-center gap-1.5">
            <CalendarDots className="size-3.5" />
            Created: {formatTimestamp(task.createdAt)}
          </p>
          <p className="flex items-center gap-1.5">
            <ClockCountdown className="size-3.5" />
            Updated: {formatTimestamp(task.updatedAt)}
          </p>
          <p className="flex items-center gap-1.5">
            {getStatusIconNode(task.status, "size-3.5")}
            Status: {STATUS_LABELS[task.status]}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            variant="outline"
            size="xs"
            onClick={() => onEdit(task)}
            className="h-7 gap-1 rounded-xl"
          >
            <PencilSimpleLine className="size-3.5" />
            Edit
          </Button>
          <Button
            variant="destructive"
            size="xs"
            onClick={() => onDelete(task.id)}
            className="h-7 gap-1 rounded-xl"
          >
            <Trash className="size-3.5" />
            Delete
          </Button>
          <Button
            variant="ghost"
            size="xs"
            className="h-7 cursor-grab gap-1 rounded-xl px-2.5 active:cursor-grabbing"
            {...listeners}
            {...attributes}
          >
            <DotsSixVertical className="size-3.5" />
            Move
          </Button>
        </div>
      </div>
    </article>
  )
}

function DragPreviewCard({ task }: { task: Task | null }) {
  if (!task) {
    return null
  }

  return (
    <article className="w-[280px] rounded-2xl border border-primary/60 bg-background p-3 shadow-xl">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium">{task.name}</p>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${getPriorityBadgeClass(task.priority)}`}
        >
          <FlagPennant className="size-3.5" weight="fill" />
          {PRIORITY_LABELS[task.priority]}
        </span>
      </div>
    </article>
  )
}

export function App() {
  const { theme, setTheme } = useTheme()
  const queryClient = useQueryClient()
  const tasksQuery = useTaskList()
  const createTaskMutation = useTaskCreate()
  const updateTaskMutation = useTaskUpdate()
  const deleteTaskMutation = useTaskDelete()

  const tasks = tasksQuery.data ?? []
  const [createLaneStatus, setCreateLaneStatus] = useState<TaskStatus | null>(
    null
  )
  const [createDraft, setCreateDraft] = useState<TaskDraft>({
    name: "",
    priority: "medium",
    status: "todo",
  })
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null)
  const [editDraft, setEditDraft] = useState<TaskDraft>({
    name: "",
    priority: "medium",
    status: "todo",
  })
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  )

  const isDark = useMemo(() => {
    if (theme === "dark") {
      return true
    }
    if (theme === "light") {
      return false
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
  }, [theme])

  function openCreateTask(status: TaskStatus) {
    setCreateDraft({
      name: "",
      priority: "medium",
      status,
    })
    setCreateLaneStatus(status)
  }

  function createNewTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = createDraft.name.trim()
    if (!name) {
      return
    }

    createTaskMutation.mutate({
      name,
      priority: createDraft.priority,
      status: createDraft.status,
    })
    setCreateLaneStatus(null)
  }

  function startEditTask(task: Task) {
    setEditingTaskId(task.id)
    setEditDraft({
      name: task.name,
      priority: task.priority,
      status: task.status,
    })
  }

  function saveTask(taskId: number) {
    const trimmedName = editDraft.name.trim()
    if (!trimmedName) {
      return
    }

    if (taskId < 0) {
      queryClient.setQueryData<Task[]>(tasksQueryKey, (current) =>
        (current ?? []).map((task) =>
          task.id === taskId
            ? {
                ...task,
                name: trimmedName,
                priority: editDraft.priority,
                status: editDraft.status,
                updatedAt: new Date().toISOString(),
              }
            : task
        )
      )
      setEditingTaskId(null)
      return
    }

    updateTaskMutation.mutate({
      id: taskId,
      name: trimmedName,
      priority: editDraft.priority,
      status: editDraft.status,
    })
    setEditingTaskId(null)
  }

  function deleteTask(taskId: number) {
    if (taskId < 0) {
      queryClient.setQueryData<Task[]>(tasksQueryKey, (current) =>
        (current ?? []).filter((task) => task.id !== taskId)
      )
      return
    }
    deleteTaskMutation.mutate({ id: taskId })
    if (editingTaskId === taskId) {
      setEditingTaskId(null)
    }
  }

  function moveTask(taskId: number, nextStatus: TaskStatus) {
    const target = tasks.find((task) => task.id === taskId)
    if (!target) {
      return
    }

    if (taskId < 0) {
      queryClient.setQueryData<Task[]>(tasksQueryKey, (current) =>
        (current ?? []).map((task) =>
          task.id === taskId
            ? {
                ...task,
                status: nextStatus,
                updatedAt: new Date().toISOString(),
              }
            : task
        )
      )
      return
    }

    updateTaskMutation.mutate({
      id: taskId,
      name: target.name,
      priority: target.priority,
      status: nextStatus,
    })
  }

  function toggleTheme() {
    setTheme(isDark ? "light" : "dark")
  }

  function handleDragStart(taskId: string) {
    setDraggedTaskId(taskId)
  }

  function handleDragEnd(event: DragEndEvent) {
    const activeTaskId = String(event.active.id)
    const overId = event.over?.id
    if (!overId) {
      setDraggedTaskId(null)
      return
    }

    const nextStatus = String(overId) as TaskStatus
    if (TASK_STATUSES.includes(nextStatus)) {
      const numericId = Number(activeTaskId)
      if (!Number.isNaN(numericId)) {
        moveTask(numericId, nextStatus)
      }
    }
    setDraggedTaskId(null)
  }

  const activeDragTask = draggedTaskId
    ? (tasks.find((task) => String(task.id) === draggedTaskId) ?? null)
    : null

  return (
    <div className="h-svh bg-gradient-to-b from-background to-muted/35 px-3 pt-[calc(env(safe-area-inset-top)+8px)] pb-[calc(env(safe-area-inset-bottom)+12px)] sm:px-4 sm:py-6">
      <main className="mx-auto flex h-full w-full max-w-[1400px] flex-col gap-4 sm:gap-5">
        <header className="sticky top-[env(safe-area-inset-top)] z-20 flex flex-col gap-3 rounded-3xl border border-border/70 bg-background/85 p-3 shadow-sm backdrop-blur sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="flex items-center gap-2 text-lg font-semibold sm:text-xl">
                <Kanban className="size-5" />
                Task Manager Board
              </h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Swipe lanes, drag cards, and manage tasks like a native board
                app.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => void tasksQuery.refresh()}
                className="h-9 rounded-2xl"
                disabled={tasksQuery.isFetching}
              >
                {tasksQuery.isFetching ? "Refreshing..." : "Refresh"}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={toggleTheme}
                className="h-9 gap-2 rounded-2xl"
              >
                {isDark ? (
                  <SunDim className="size-4" />
                ) : (
                  <MoonStars className="size-4" />
                )}
                <span className="hidden sm:inline">
                  {isDark ? "Light Mode" : "Dark Mode"}
                </span>
              </Button>
            </div>
          </div>
        </header>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={(event) => handleDragStart(String(event.active.id))}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setDraggedTaskId(null)}
        >
          <section className="-mx-1 min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto px-1 pb-2 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex h-full gap-3">
              {TASK_STATUSES.map((status) => {
                const statusTasks = tasks.filter(
                  (task) => task.status === status
                )
                const isCreatingHere = createLaneStatus === status

                return (
                  <div
                    key={status}
                    className="min-w-[84vw] flex-1 sm:min-w-[360px] lg:min-w-0"
                  >
                    <StatusColumn
                      status={status}
                      tasks={statusTasks}
                      footer={
                        isCreatingHere ? (
                          <form onSubmit={createNewTask} className="space-y-2">
                            <div className="space-y-1.5">
                              <Label
                                className="sr-only"
                                htmlFor={`create-task-name-${status}`}
                              >
                                Task name
                              </Label>
                              <Input
                                id={`create-task-name-${status}`}
                                value={createDraft.name}
                                onChange={(event) =>
                                  setCreateDraft((current) => ({
                                    ...current,
                                    name: event.target.value,
                                  }))
                                }
                                placeholder="Task name"
                                className="h-10 rounded-2xl"
                                autoFocus
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                              <Select
                                value={createDraft.priority}
                                onValueChange={(value) =>
                                  setCreateDraft((current) => ({
                                    ...current,
                                    priority: value as TaskPriority,
                                  }))
                                }
                              >
                                <SelectTrigger className="h-10 w-full rounded-2xl border border-input bg-background px-3">
                                  <SelectValue placeholder="Priority" />
                                </SelectTrigger>
                                <SelectContent>
                                  {TASK_PRIORITIES.map((priority) => (
                                    <SelectItem key={priority} value={priority}>
                                      {PRIORITY_LABELS[priority]}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>

                              <Select
                                value={createDraft.status}
                                onValueChange={(value) =>
                                  setCreateDraft((current) => ({
                                    ...current,
                                    status: value as TaskStatus,
                                  }))
                                }
                              >
                                <SelectTrigger className="h-10 w-full rounded-2xl border border-input bg-background px-3">
                                  <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                  {TASK_STATUSES.map((value) => (
                                    <SelectItem key={value} value={value}>
                                      {STATUS_LABELS[value]}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>

                            <div className="flex gap-2">
                              <Button
                                type="submit"
                                className="h-10 flex-1 rounded-2xl"
                              >
                                Create
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                className="h-10 rounded-2xl"
                                onClick={() => setCreateLaneStatus(null)}
                              >
                                Cancel
                              </Button>
                            </div>
                          </form>
                        ) : (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-9 w-full justify-start gap-2 rounded-2xl text-muted-foreground hover:text-foreground"
                            onClick={() => openCreateTask(status)}
                          >
                            <Plus className="size-4" />
                            Add Task
                          </Button>
                        )
                      }
                    >
                      {statusTasks.map((task) => {
                        const isEditing = editingTaskId === task.id

                        return (
                          <TaskCard
                            key={task.id}
                            task={task}
                            isEditing={isEditing}
                            isActiveDrag={draggedTaskId === String(task.id)}
                            onEdit={startEditTask}
                            onDelete={deleteTask}
                            renderEditForm={() => (
                              <div className="space-y-2">
                                <input
                                  type="text"
                                  value={editDraft.name}
                                  onChange={(event) =>
                                    setEditDraft((current) => ({
                                      ...current,
                                      name: event.target.value,
                                    }))
                                  }
                                  className="h-9 w-full rounded-xl border border-input bg-background px-2 text-sm ring-ring transition outline-none focus:ring-2"
                                  aria-label="Edit task name"
                                />
                                <div className="grid grid-cols-2 gap-2">
                                  <Select
                                    value={editDraft.priority}
                                    onValueChange={(value) =>
                                      setEditDraft((current) => ({
                                        ...current,
                                        priority: value as TaskPriority,
                                      }))
                                    }
                                  >
                                    <SelectTrigger className="h-9 w-full rounded-xl border border-input bg-background px-2 text-sm">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {TASK_PRIORITIES.map((priority) => (
                                        <SelectItem
                                          key={priority}
                                          value={priority}
                                        >
                                          {PRIORITY_LABELS[priority]}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <Select
                                    value={editDraft.status}
                                    onValueChange={(value) =>
                                      setEditDraft((current) => ({
                                        ...current,
                                        status: value as TaskStatus,
                                      }))
                                    }
                                  >
                                    <SelectTrigger className="h-9 w-full rounded-xl border border-input bg-background px-2 text-sm">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {TASK_STATUSES.map((value) => (
                                        <SelectItem key={value} value={value}>
                                          {STATUS_LABELS[value]}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div className="flex gap-2">
                                  <Button
                                    size="xs"
                                    onClick={() => saveTask(task.id)}
                                    className="h-8 gap-1 rounded-xl"
                                  >
                                    <CheckCircle className="size-3.5" />
                                    Save
                                  </Button>
                                  <Button
                                    size="xs"
                                    variant="ghost"
                                    onClick={() => setEditingTaskId(null)}
                                    className="h-8 rounded-xl"
                                  >
                                    Cancel
                                  </Button>
                                </div>
                              </div>
                            )}
                          />
                        )
                      })}
                    </StatusColumn>
                  </div>
                )
              })}
            </div>
          </section>
          <DragOverlay>
            <DragPreviewCard task={activeDragTask} />
          </DragOverlay>
        </DndContext>
      </main>
    </div>
  )
}

export default App
