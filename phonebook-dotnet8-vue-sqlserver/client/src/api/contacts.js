// Thin client for the ASP.NET Core JSON API at /api/contacts.

async function request(path, options = {}) {
  const response = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })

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
