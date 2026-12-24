import { flushPromises, mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'

const { loginUser } = vi.hoisted(() => ({ loginUser: vi.fn() }))

vi.mock('../services/api', () => ({
  loginUser,
  getApiErrorMessage: (error, fallback) => error?.userMessage || fallback,
}))

import LoginView from './LoginView.vue'
import { clearSession, getToken, setSession, useAuth } from '../services/auth'

describe('LoginView authentication synchronization', () => {
  beforeEach(() => {
    clearSession()
    loginUser.mockReset()
  })

  it('stores the returned session before navigating to contacts', async () => {
    setSession({
      access_token: 'old-account-token',
      user: { id: 6, name: 'Previous Account', email: 'previous@example.com' },
    })
    loginUser.mockResolvedValue({
      access_token: 'jwt-for-ada',
      token_type: 'bearer',
      user: { id: 7, name: 'Ada Lovelace', email: 'ada@example.com' },
    })
    loginUser.mockImplementationOnce(() => {
      expect(getToken()).toBeNull()
      return Promise.resolve({
        access_token: 'jwt-for-ada',
        token_type: 'bearer',
        user: { id: 7, name: 'Ada Lovelace', email: 'ada@example.com' },
      })
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/login', name: 'login', component: LoginView },
        { path: '/contacts', name: 'contacts', component: { template: '<div />' } },
      ],
    })
    await router.push('/login')
    await router.isReady()
    const wrapper = mount(LoginView, { global: { plugins: [router] } })

    await wrapper.get('#login-email').setValue('ada@example.com')
    await wrapper.get('#login-password').setValue('password123')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(loginUser).toHaveBeenCalledWith({ email: 'ada@example.com', password: 'password123' })
    expect(getToken()).toBe('jwt-for-ada')
    expect(useAuth().user.value).toMatchObject({ name: 'Ada Lovelace', email: 'ada@example.com' })
    expect(localStorage.getItem('phonebook_user')).toBeNull()
    expect(router.currentRoute.value.name).toBe('contacts')
  })

  it('clears the previous account before a failed account switch', async () => {
    setSession({
      access_token: 'previous-token',
      user: { id: 2, name: 'Previous User', email: 'previous@example.com' },
    })
    loginUser.mockRejectedValue({ userMessage: 'Invalid email or password.' })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/login', name: 'login', component: LoginView }],
    })
    await router.push('/login')
    await router.isReady()
    const wrapper = mount(LoginView, { global: { plugins: [router] } })

    await wrapper.get('#login-email').setValue('new@example.com')
    await wrapper.get('#login-password').setValue('wrong-password')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(getToken()).toBeNull()
    expect(useAuth().user.value).toBeNull()
    expect(wrapper.get('[role="alert"]').text()).toBe('Invalid email or password.')
  })
})
