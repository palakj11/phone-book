import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AddContactView from './AddContactView.vue'
import { createTestRouter } from '../test/router'

const { createContact, notify } = vi.hoisted(() => ({
  createContact: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('../services/api', () => ({
  createContact,
  getApiErrorMessage: (error, fallback) => error?.userMessage || fallback,
}))

vi.mock('../services/notifications', () => ({ notify }))

async function mountView() {
  const router = createTestRouter()
  await router.push('/contacts/add')
  await router.isReady()
  return { router, wrapper: mount(AddContactView, { global: { plugins: [router] } }) }
}

describe('AddContactView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    createContact.mockResolvedValue({ id: 1 })
  })

  it('creates a contact and returns to the contact list', async () => {
    const { router, wrapper } = await mountView()

    await wrapper.find('#contact-name').setValue('Ada Lovelace')
    await wrapper.find('#contact-phone').setValue('+919876543210')
    await wrapper.find('#contact-email').setValue('ada@example.com')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(createContact).toHaveBeenCalledWith({
      name: 'Ada Lovelace',
      phone_number: '+919876543210',
      email: 'ada@example.com',
      address: null,
    })
    expect(notify).toHaveBeenCalledWith('Contact added successfully.')
    expect(router.currentRoute.value.path).toBe('/contacts')
  })

  it('displays an API error without leaving the form', async () => {
    createContact.mockRejectedValue({ userMessage: 'A contact with this email already exists.' })
    const { router, wrapper } = await mountView()

    await wrapper.find('#contact-name').setValue('Ada Lovelace')
    await wrapper.find('#contact-phone').setValue('+919876543210')
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.find('.form-alert').text()).toContain('email already exists')
    expect(router.currentRoute.value.path).toBe('/contacts/add')
  })
})
