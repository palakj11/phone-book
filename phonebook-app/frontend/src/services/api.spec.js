import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockClient } = vi.hoisted(() => ({
  mockClient: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
    interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } },
  },
}))

vi.mock('axios', () => ({
  default: { create: vi.fn(() => mockClient) },
}))

import axios from 'axios'
import { clearSession, setSession } from './auth'
import {
  createContact,
  deleteContact,
  getApiErrorMessage,
  getContactById,
  getContacts,
  updateContact,
} from './api'

const axiosConfig = axios.create.mock.calls[0][0]
const attachToken = mockClient.interceptors.request.use.mock.calls[0][0]
const handleError = mockClient.interceptors.response.use.mock.calls[0][1]

const contact = {
  id: 1,
  name: 'Ada Lovelace',
  phone_number: '+919876543210',
  email: 'ada@example.com',
  address: 'London',
}

describe('API service', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    clearSession()
  })

  it('uses a same-origin /api base URL by default', () => {
    expect(axiosConfig).toEqual(
      expect.objectContaining({ baseURL: '/api' }),
    )
  })

  it('attaches the current token and removes a stale authorization header after logout', () => {
    setSession({ access_token: 'old-token', user: { name: 'Ada', email: 'ada@example.com' } })
    const authenticated = attachToken({ headers: {} })
    expect(authenticated.headers.Authorization).toBe('Bearer old-token')

    clearSession()
    const loggedOut = attachToken({ headers: { Authorization: 'Bearer old-token' } })
    expect(loggedOut.headers.Authorization).toBeUndefined()
  })

  it('fetches all contacts', async () => {
    mockClient.get.mockResolvedValue({ data: [contact] })

    await expect(getContacts()).resolves.toEqual([contact])
    expect(mockClient.get).toHaveBeenCalledWith('/contacts')
  })

  it('fetches a contact by ID', async () => {
    mockClient.get.mockResolvedValue({ data: contact })

    await expect(getContactById(1)).resolves.toEqual(contact)
    expect(mockClient.get).toHaveBeenCalledWith('/contacts/1')
  })

  it('creates a contact', async () => {
    mockClient.post.mockResolvedValue({ data: contact })
    const payload = { name: 'Ada Lovelace', phone_number: '+919876543210' }

    await expect(createContact(payload)).resolves.toEqual(contact)
    expect(mockClient.post).toHaveBeenCalledWith('/contacts', payload)
  })

  it('updates a contact', async () => {
    mockClient.put.mockResolvedValue({ data: contact })

    await expect(updateContact(1, { name: 'Ada' })).resolves.toEqual(contact)
    expect(mockClient.put).toHaveBeenCalledWith('/contacts/1', { name: 'Ada' })
  })

  it('deletes a contact', async () => {
    const response = { status: 204 }
    mockClient.delete.mockResolvedValue(response)

    await expect(deleteContact(1)).resolves.toEqual(response)
    expect(mockClient.delete).toHaveBeenCalledWith('/contacts/1')
  })

  it('maps response error details to userMessage', async () => {
    const error = { response: { data: { detail: 'Contact not found.' } } }

    await expect(handleError(error)).rejects.toMatchObject({
      userMessage: 'Contact not found.',
    })
  })

  it('maps Pydantic validation error arrays to userMessage', async () => {
    const error = {
      response: { data: { detail: [{ msg: 'Invalid email' }, { msg: 'Bad phone' }] } },
    }

    await expect(handleError(error)).rejects.toMatchObject({
      userMessage: 'Invalid email Bad phone',
    })
  })

  it('reports network failures', async () => {
    await expect(handleError(new Error('Network Error'))).rejects.toMatchObject({
      userMessage: 'Unable to reach the API. Check that the backend is running.',
    })
  })

  it('falls back to a default error message', () => {
    expect(getApiErrorMessage({}, 'Custom fallback')).toBe('Custom fallback')
  })
})
