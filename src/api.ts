export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:3001").replace(/\/+$/, "")

const TOKEN_KEY = "loop-auth-token-v1"

export type ApiUser = {
  id: number
  firstName: string
  username: string
  email: string
  city: string
  homeType: string
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export function getStoredToken() {
  try { return window.localStorage.getItem(TOKEN_KEY) || "" } catch { return "" }
}

export function storeToken(token: string) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token)
    else window.localStorage.removeItem(TOKEN_KEY)
  } catch { /* Keep auth working for this session when storage is unavailable. */ }
}

async function request<T>(path: string, options: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method: options.method || "GET",
      headers: {
        ...(options.body !== undefined ? { "content-type": "application/json" } : {}),
        ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError("We couldn’t reach the server. Check your connection and try again.", 0)
  }
  if (response.status === 204) return undefined as T
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new ApiError(data.error || "Something went wrong. Please try again.", response.status)
  return data as T
}

type AuthResponse = { token: string; user: ApiUser }

export const api = {
  register: (body: { firstName: string; username: string; email: string; password: string; city: string; homeType: string }) =>
    request<AuthResponse>("/auth/register", { method: "POST", body }),
  login: (id: string, password: string) =>
    request<AuthResponse>("/auth/login", { method: "POST", body: { id, password } }),
  logout: (token: string) => request<void>("/auth/logout", { method: "POST", token }),
  me: (token: string) => request<{ user: ApiUser }>("/auth/me", { token }),
  updateProfile: (token: string, body: Partial<Omit<ApiUser, "id">> & { password?: string }) =>
    request<{ user: ApiUser }>("/profile", { method: "PATCH", body, token }),
}
