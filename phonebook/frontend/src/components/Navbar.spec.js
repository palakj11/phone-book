import { mount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import Navbar from './Navbar.vue'
import { clearSession, setSession } from '../services/auth'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [
    { path: '/', name: 'dashboard', component: { template: '<div />' } },
    { path: '/contacts', name: 'contacts', component: { template: '<div />' } },
    { path: '/login', name: 'login', component: { template: '<div />' } },
    { path: '/register', name: 'register', component: { template: '<div />' } },
    { path: '/contacts/add', name: 'contact-add', component: { template: '<div />' } },
  ],
})

afterEach(() => {
  clearSession()
})

describe('Navbar authentication state', () => {
  it('shows the profile after login and clears it before returning to login on logout', async () => {
    await router.push('/contacts')
    await router.isReady()
    setSession({
      access_token: 'test-token',
      user: { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' },
    })

    const wrapper = mount(Navbar, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('Ada Lovelace')
    expect(wrapper.text()).toContain('ada@example.com')
    expect(wrapper.text()).toContain('AL')

    await wrapper.get('button').trigger('click')
    await flushPromises()

    expect(router.currentRoute.value.name).toBe('login')
    expect(wrapper.text()).not.toContain('Ada Lovelace')
    expect(wrapper.text()).not.toContain('ada@example.com')
    expect(wrapper.text()).toContain('Log in')
    expect(wrapper.text()).toContain('Create account')
  })

  it('hides cached profile data when the token is gone and navigation changes', async () => {
    await router.push('/contacts')
    setSession({
      access_token: 'test-token',
      user: { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' },
    })
    const wrapper = mount(Navbar, { global: { plugins: [router] } })
    await flushPromises()

    // Simulate a token removed without updating the in-memory profile ref.
    localStorage.removeItem('phonebook_token')
    await router.push('/login')
    await flushPromises()

    expect(wrapper.text()).not.toContain('Ada Lovelace')
    expect(wrapper.text()).not.toContain('ada@example.com')
    expect(wrapper.text()).not.toContain('Log out')
    expect(wrapper.text()).toContain('Create account')
  })
})
