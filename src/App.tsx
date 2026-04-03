import {
  closestCorners,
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
import {
  CalendarDots,
  CheckCircle,
  Circle,
  ClockCountdown,
  FlagPennant,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  createTask,
  PRIORITY_LABELS,
  sampleTasks,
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
}

type TaskCardProps = {
  task: Task
  isEditing: boolean
  isActiveDrag: boolean
  onEdit: (task: Task) => void
  onDelete: (taskId: string) => void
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

function getStatusIconNode(status: TaskStatus, className: string) {
  if (status === "todo") {
    return <Circle className={className} weight="duotone" />
  }
  if (status === "in-progress") {
    return <ClockCountdown className={className} weight="duotone" />
  }
  return <CheckCircle className={className} weight="duotone" />
}

function StatusColumn({ status, tasks, children }: StatusColumnProps) {
  const { isOver, setNodeRef } = useDroppable({
    id: status,
  })

  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl border bg-card p-3 transition sm:p-4 ${isOver ? "border-primary ring-2 ring-primary/30" : "border-border"}`}
    >
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold sm:text-base">
          {getStatusIconNode(status, "size-4 text-muted-foreground")}
          {STATUS_LABELS[status]}
        </h2>
        <span className="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">
          {tasks.length}
        </span>
      </div>
      <div className="space-y-2">
        {children}
        {tasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-background p-3 text-xs text-muted-foreground">
            Drop tasks here.
          </p>
        ) : null}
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
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable(
    {
      id: task.id,
      data: {
        type: "task",
        taskId: task.id,
      },
      disabled: isEditing,
    }
  )

  const dragStyle: CSSProperties = {
    transform: CSS.Translate.toString(transform),
  }

  if (isEditing) {
    return (
      <article className="rounded-xl border border-border bg-background p-3">
        {renderEditForm(task)}
      </article>
    )
  }

  return (
    <article
      ref={setNodeRef}
      style={dragStyle}
      className={`rounded-xl border bg-background p-3 transition ${isDragging || isActiveDrag ? "border-primary/60 opacity-60 shadow-lg" : "border-border"}`}
    >
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium">{task.name}</p>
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
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="xs"
            onClick={() => onEdit(task)}
            className="gap-1"
          >
            <PencilSimpleLine className="size-3.5" />
            Edit
          </Button>
          <Button
            variant="destructive"
            size="xs"
            onClick={() => onDelete(task.id)}
            className="gap-1"
          >
            <Trash className="size-3.5" />
            Delete
          </Button>
          <Button
            variant="ghost"
            size="xs"
            className="cursor-grab gap-1 active:cursor-grabbing"
            {...listeners}
            {...attributes}
          >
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
    <article className="w-[280px] rounded-xl border border-primary/60 bg-background p-3 shadow-xl">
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
  const [tasks, setTasks] = useState<Task[]>(sampleTasks)
  const [newTaskName, setNewTaskName] = useState("")
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>("medium")
  const [newTaskStatus, setNewTaskStatus] = useState<TaskStatus>("todo")
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState<TaskDraft>({
    name: "",
    priority: "medium",
    status: "todo",
  })
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const isDark = useMemo(() => {
    if (theme === "dark") {
      return true
    }
    if (theme === "light") {
      return false
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
  }, [theme])

  function createNewTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = newTaskName.trim()
    if (!name) {
      return
    }

    setTasks((currentTasks) => [
      createTask({
        name,
        priority: newTaskPriority,
        status: newTaskStatus,
      }),
      ...currentTasks,
    ])
    setNewTaskName("")
    setNewTaskPriority("medium")
    setNewTaskStatus("todo")
  }

  function startEditTask(task: Task) {
    setEditingTaskId(task.id)
    setEditDraft({
      name: task.name,
      priority: task.priority,
      status: task.status,
    })
  }

  function saveTask(taskId: string) {
    const trimmedName = editDraft.name.trim()
    if (!trimmedName) {
      return
    }

    setTasks((currentTasks) =>
      currentTasks.map((task) =>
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
  }

  function deleteTask(taskId: string) {
    setTasks((currentTasks) => currentTasks.filter((task) => task.id !== taskId))
    if (editingTaskId === taskId) {
      setEditingTaskId(null)
    }
  }

  function moveTask(taskId: string, nextStatus: TaskStatus) {
    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === taskId && task.status !== nextStatus
          ? { ...task, status: nextStatus, updatedAt: new Date().toISOString() }
          : task
      )
    )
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
      moveTask(activeTaskId, nextStatus)
    }
    setDraggedTaskId(null)
  }

  const activeDragTask = draggedTaskId
    ? tasks.find((task) => task.id === draggedTaskId) ?? null
    : null

  return (
    <div className="min-h-svh bg-background px-3 py-4 sm:px-4 sm:py-6">
      <main className="mx-auto flex w-full max-w-7xl flex-col gap-4 sm:gap-6">
        <header className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-semibold sm:text-xl">Task Manager Board</h1>
              <p className="text-xs text-muted-foreground sm:text-sm">
                Mobile-first task tracking with drag-and-drop status workflow.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={toggleTheme} className="gap-2">
              {isDark ? <SunDim className="size-4" /> : <MoonStars className="size-4" />}
              {isDark ? "Light Mode" : "Dark Mode"}
            </Button>
          </div>

          <form onSubmit={createNewTask} className="grid gap-2 sm:grid-cols-4">
            <input
              type="text"
              value={newTaskName}
              onChange={(event) => setNewTaskName(event.target.value)}
              placeholder="Task name"
              className="h-10 rounded-xl border border-input bg-background px-3 text-sm outline-none ring-ring transition focus:ring-2"
              aria-label="Task name"
            />
            <Select
              value={newTaskPriority}
              onValueChange={(value) => setNewTaskPriority(value as TaskPriority)}
            >
              <SelectTrigger className="h-10 w-full rounded-xl border border-input bg-background px-3">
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
              value={newTaskStatus}
              onValueChange={(value) => setNewTaskStatus(value as TaskStatus)}
            >
              <SelectTrigger className="h-10 w-full rounded-xl border border-input bg-background px-3">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                {TASK_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button type="submit" className="h-10 gap-2">
              <Plus className="size-4" />
              Add Task
            </Button>
          </form>
        </header>

        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragStart={(event) => handleDragStart(String(event.active.id))}
          onDragEnd={handleDragEnd}
          onDragCancel={() => setDraggedTaskId(null)}
        >
          <section className="grid gap-3 md:grid-cols-3">
            {TASK_STATUSES.map((status) => {
              const statusTasks = tasks.filter((task) => task.status === status)

              return (
                <StatusColumn key={status} status={status} tasks={statusTasks}>
                  {statusTasks.map((task) => {
                    const isEditing = editingTaskId === task.id

                    return (
                      <TaskCard
                        key={task.id}
                        task={task}
                        isEditing={isEditing}
                        isActiveDrag={draggedTaskId === task.id}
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
                              className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm outline-none ring-ring transition focus:ring-2"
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
                                <SelectTrigger className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm">
                                  <SelectValue />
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
                                value={editDraft.status}
                                onValueChange={(value) =>
                                  setEditDraft((current) => ({
                                    ...current,
                                    status: value as TaskStatus,
                                  }))
                                }
                              >
                                <SelectTrigger className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm">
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
                              <Button size="xs" onClick={() => saveTask(task.id)} className="gap-1">
                                <CheckCircle className="size-3.5" />
                                Save
                              </Button>
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => setEditingTaskId(null)}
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
              )
            })}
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
