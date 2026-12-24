import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import ContactListView from './ContactListView.vue'
import { createTestRouter } from '../test/router'

const { getContacts, deleteContact, notify } = vi.hoisted(() => ({
  getContacts: vi.fn(),
  deleteContact: vi.fn(),
  notify: vi.fn(),
}))

vi.mock('../services/api', () => ({
  getContacts,
  deleteContact,
  getApiErrorMessage: (error, fallback) => error?.userMessage || fallback,
}))

vi.mock('../services/notifications', () => ({ notify }))

const contacts = [
  {
    id: 1,
    name: 'Ada Lovelace',
    phone_number: '+919876543210',
    email: 'ada@example.com',
    address: 'London',
    created_at: '2026-01-01T10:00:00Z',
  },
  {
    id: 2,
    name: 'Grace Hopper',
    phone_number: '+919999999999',
    email: 'grace@example.com',
    address: 'New York',
    created_at: '2026-01-02T10:00:00Z',
  },
]

function mountView() {
  return mount(ContactListView, {
    global: {
      plugins: [createTestRouter()],
      stubs: { Teleport: true },
    },
  })
}

describe('ContactListView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getContacts.mockResolvedValue(contacts)
    deleteContact.mockResolvedValue({ status: 204 })
  })

  it('renders contacts returned by the API', async () => {
    const wrapper = mountView()
    await flushPromises()

    expect(getContacts).toHaveBeenCalledOnce()
    expect(wrapper.findAll('.contact-card')).toHaveLength(2)
    expect(wrapper.text()).toContain('Ada Lovelace')
    expect(wrapper.text()).toContain('Grace Hopper')
    expect(wrapper.text()).toContain('Contacts 2')
  })

  it('filters the contact list by name and by phone number', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('input[type="search"]').setValue('grace')
    expect(wrapper.findAll('.contact-card')).toHaveLength(1)
    expect(wrapper.text()).toContain('Grace Hopper')
    expect(wrapper.text()).not.toContain('Ada Lovelace')

    await wrapper.find('input[type="search"]').setValue('98765')
    expect(wrapper.findAll('.contact-card')).toHaveLength(1)
    expect(wrapper.text()).toContain('Ada Lovelace')

    await wrapper.find('input[type="search"]').setValue('nobody')
    expect(wrapper.text()).toContain('No matches found')
    expect(wrapper.findAll('.contact-card')).toHaveLength(0)

    await wrapper.find('.text-button').trigger('click')
    expect(wrapper.findAll('.contact-card')).toHaveLength(2)
  })

  it('deletes a contact after confirmation', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('[aria-label="Delete Ada Lovelace"]').trigger('click')
    expect(wrapper.find('[role="dialog"]').exists()).toBe(true)

    await wrapper.find('[role="dialog"] .button--danger').trigger('click')
    await flushPromises()

    expect(deleteContact).toHaveBeenCalledWith(1)
    expect(notify).toHaveBeenCalledWith('Contact deleted.')
    expect(wrapper.findAll('.contact-card')).toHaveLength(1)
    expect(wrapper.text()).not.toContain('Ada Lovelace')
    expect(wrapper.text()).toContain('Contacts 1')
  })

  it('keeps the contact when deletion is cancelled', async () => {
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('[aria-label="Delete Ada Lovelace"]').trigger('click')
    await wrapper.find('[role="dialog"] .button--secondary').trigger('click')

    expect(deleteContact).not.toHaveBeenCalled()
    expect(wrapper.findAll('.contact-card')).toHaveLength(2)
  })

  it('shows an API error message when loading fails', async () => {
    getContacts.mockRejectedValue({ userMessage: 'Unable to reach the API.' })
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[role="alert"]').text()).toContain('Unable to reach the API.')
  })
})
