import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ContactDetailView from './ContactDetailView.vue'
import { createTestRouter } from '../test/router'

const { getContactById, deleteContact, notify } = vi.hoisted(() => ({
  getContactById: vi.fn(),
  deleteContact: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('../services/api', () => ({
  getContactById,
  deleteContact,
  getApiErrorMessage: (error, fallback) => error?.userMessage || fallback,
}))

vi.mock('../services/notifications', () => ({ notify }))

const contact = {
  id: 1,
  name: 'Ada Lovelace',
  phone_number: '+919876543210',
  email: 'ada@example.com',
  address: 'London',
  created_at: '2026-01-01T10:00:00Z',
}

async function mountView() {
  const router = createTestRouter()
  await router.push('/contacts/1')
  await router.isReady()
  return {
    router,
    wrapper: mount(ContactDetailView, {
      global: { plugins: [router], stubs: { Teleport: true } },
    }),
  }
}

describe('ContactDetailView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getContactById.mockResolvedValue(contact)
    deleteContact.mockResolvedValue({ status: 204 })
  })

  it('renders the contact details', async () => {
    const { wrapper } = await mountView()
    await flushPromises()

    expect(wrapper.text()).toContain('Ada Lovelace')
    expect(wrapper.text()).toContain('+919876543210')
    expect(wrapper.text()).toContain('ada@example.com')
    expect(wrapper.text()).toContain('London')
  })

  it('deletes the contact after confirmation', async () => {
    const { router, wrapper } = await mountView()
    await flushPromises()

    await wrapper.find('.button--danger-soft').trigger('click')
    await wrapper.find('[role="dialog"] .button--danger').trigger('click')
    await flushPromises()

    expect(deleteContact).toHaveBeenCalledWith(1)
    expect(notify).toHaveBeenCalledWith('Contact deleted.')
    expect(router.currentRoute.value.path).toBe('/contacts')
  })
})
