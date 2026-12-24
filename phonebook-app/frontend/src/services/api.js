import axios from 'axios'
import { clearSession, getToken } from './auth'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 10000,
})

api.interceptors.request.use((config) => {
  const token = getToken()
  config.headers = config.headers || {}
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  } else if (typeof config.headers.delete === 'function') {
    config.headers.delete('Authorization')
  } else {
    delete config.headers.Authorization
  }
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') {
      error.userMessage = detail
    } else if (Array.isArray(detail)) {
      error.userMessage = detail.map((item) => item.msg).join(' ')
    } else if (!error.response) {
      error.userMessage = 'Unable to reach the API. Check that the backend is running.'
    } else {
      error.userMessage = 'Something went wrong. Please try again.'
    }

    if (error.response?.status === 401) {
      const url = error.config?.url || ''
      const isAuthCall = url.includes('/auth/login') || url.includes('/auth/register')
      if (!isAuthCall) {
        clearSession()
        error.isAuthError = true
        if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
          window.location.assign('/login')
        }
      }
    }

    return Promise.reject(error)
  },
)

export function getContacts() {
  return api.get('/contacts').then(({ data }) => data)
}

export function getContactById(id) {
  return api.get(`/contacts/${encodeURIComponent(id)}`).then(({ data }) => data)
}

export function createContact(data) {
  return api.post('/contacts', data).then(({ data: contact }) => contact)
}

export function updateContact(id, data) {
  return api
    .put(`/contacts/${encodeURIComponent(id)}`, data)
    .then(({ data: contact }) => contact)
}

export function deleteContact(id) {
  return api.delete(`/contacts/${encodeURIComponent(id)}`)
}

export function registerUser(data) {
  return api.post('/auth/register', data).then(({ data: payload }) => payload)
}

export function loginUser(data) {
  return api.post('/auth/login', data).then(({ data: payload }) => payload)
}

export function getCurrentUser() {
  return api.get('/auth/me').then(({ data }) => data)
}

export function getApiErrorMessage(error, fallback = 'Please try again.') {
  return error?.userMessage || fallback
}
