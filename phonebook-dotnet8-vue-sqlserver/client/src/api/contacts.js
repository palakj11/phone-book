// Thin client for the ASP.NET Core JSON API at /api/contacts.

export const AUTH_TOKEN_KEY = 'phonebook_auth_token'
export const AUTH_USER_KEY = 'phonebook_auth_user'

export function getAuthToken() {
  return localStorage.getItem(AUTH_TOKEN_KEY)
}

export function setAuthSession(auth) {
  localStorage.setItem(AUTH_TOKEN_KEY, auth.token)
  localStorage.setItem(
    AUTH_USER_KEY,
    JSON.stringify({ username: auth.username, displayName: auth.displayName, expiresAtUtc: auth.expiresAtUtc }),
  )
}

export function clearAuthSession() {
  localStorage.removeItem(AUTH_TOKEN_KEY)
  localStorage.removeItem(AUTH_USER_KEY)
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

async function request(path, options = {}) {
  const token = getAuthToken()
  const headers = { ...(options.headers || {}) }
  // Only set JSON content-type when sending a body (avoids empty-body quirks).
  if (options.body != null) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(path, { ...options, headers })

  const text = await response.text()
  let payload = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { message: text }
    }
  }

  if (!response.ok) {
    // Expired/invalid token -> clear local session so UI returns to login.
    if (response.status === 401) clearAuthSession()
    const message =
      (Array.isArray(payload?.errors) && payload.errors.join(' ')) ||
      payload?.message ||
      `Request failed (${response.status}).`
    const error = new Error(message)
    error.status = response.status
    throw error
  }

  return payload
}

export function login(username, password) {
  return request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export function register(displayName, username, password) {
  return request('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ displayName, username, password }),
  })
}

export function fetchMe() {
  return request('/api/auth/me')
}

export function fetchContacts(pageNumber = 1, pageSize = 10, searchTerm = '') {
  const params = new URLSearchParams({ pageNumber, pageSize, searchTerm })
  return request(`/api/contacts?${params}`)
}

export function fetchContactById(id) {
  return request(`/api/contacts/${id}`)
}

export function createContact(contact) {
  return request('/api/contacts', {
    method: 'POST',
    body: JSON.stringify(contact),
  })
}

export function updateContact(id, contact) {
  return request(`/api/contacts/${id}`, {
    method: 'PUT',
    body: JSON.stringify(contact),
  })
}

export function deleteContact(id) {
  return request(`/api/contacts/${id}`, { method: 'DELETE' })
}

export function phoneNumberExists(phoneNumber, excludeId = null) {
  const params = new URLSearchParams({ phoneNumber })
  if (excludeId != null) params.set('excludeId', excludeId)
  return request(`/api/contacts/exists?${params}`)
}
