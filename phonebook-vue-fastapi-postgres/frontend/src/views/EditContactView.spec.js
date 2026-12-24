import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import EditContactView from './EditContactView.vue'
import { createTestRouter } from '../test/router'

const { getContactById, updateContact, notify } = vi.hoisted(() => ({
  getContactById: vi.fn(),
  updateContact: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('../services/api', () => ({
  getContactById,
  updateContact,
  getApiErrorMessage: (error, fallback) => error?.userMessage || fallback,
}))

vi.mock('../services/notifications', () => ({ notify }))

const existingContact = {
  id: 1,
  name: 'Ada Lovelace',
  phone_number: '+919876543210',
  email: 'ada@example.com',
  address: 'London',
  created_at: '2026-01-01T10:00:00Z',
}

async function mountView() {
  const router = createTestRouter()
  await router.push('/contacts/1/edit')
  await router.isReady()
  return { router, wrapper: mount(EditContactView, { global: { plugins: [router] } }) }
}

describe('EditContactView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getContactById.mockResolvedValue(existingContact)
    updateContact.mockResolvedValue({ ...existingContact, name: 'Augusta Ada King' })
  })

  it('loads the contact, updates it and navigates to the detail page', async () => {
    const { router, wrapper } = await mountView()
    await flushPromises()

    expect(getContactById).toHaveBeenCalledWith('1')
    expect(wrapper.find('#contact-name').element.value).toBe('Ada Lovelace')

    await wrapper.find('#contact-name').setValue('Augusta Ada King')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(updateContact).toHaveBeenCalledWith(1, {
      name: 'Augusta Ada King',
      phone_number: '+919876543210',
      email: 'ada@example.com',
      address: 'London',
    })
    expect(notify).toHaveBeenCalledWith('Contact updated successfully.')
    expect(router.currentRoute.value.path).toBe('/contacts/1')
  })

  it('shows an error when loading the contact fails', async () => {
    getContactById.mockRejectedValue({ userMessage: 'Contact not found.' })
    const { wrapper } = await mountView()
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('Contact not found.')
  })
})
