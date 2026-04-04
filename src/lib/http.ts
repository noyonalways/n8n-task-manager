import axios from "axios"

import { getEnv } from "@/config/env"

const env = getEnv()

export const http = axios.create({
  baseURL: env.n8nBaseUrl,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
})
