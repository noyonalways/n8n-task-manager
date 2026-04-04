type AppEnv = {
  n8nBaseUrl: string
  tasksPath: string
  tasksPatchPath: string
  tasksDeletePath: string
}

function getString(value: unknown, fallback: string) {
  if (typeof value === "string" && value.trim().length > 0) {
    return value.trim()
  }
  return fallback
}

let cachedEnv: AppEnv | null = null

export function getEnv(): AppEnv {
  if (cachedEnv) {
    return cachedEnv
  }

  const baseUrl = getString(
    import.meta.env.VITE_N8N_BASE_URL,
    "https://7-208.n8n.dignityhost.com"
  )
  const tasksPath = getString(
    import.meta.env.VITE_N8N_TASKS_PATH,
    "/webhook-test/tasks"
  )
  const tasksPatchPath = getString(
    import.meta.env.VITE_N8N_TASKS_PATCH_PATH,
    "/webhook-test/b4ed69ae-47b4-49c8-b413-adaf2a983e84/tasks"
  )
  const tasksDeletePath = getString(
    import.meta.env.VITE_N8N_TASKS_DELETE_PATH,
    tasksPatchPath
  )

  cachedEnv = {
    n8nBaseUrl: baseUrl,
    tasksPath,
    tasksPatchPath,
    tasksDeletePath,
  }

  return cachedEnv
}
