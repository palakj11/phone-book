import { afterEach, describe, expect, it } from 'vitest'
import router from './index'
import { clearSession, setSession } from '../services/auth'

afterEach(() => {
  clearSession()
})

describe('authentication route guards', () => {
  it('redirects unauthenticated users away from contacts', async () => {
    clearSession()

    await router.push('/contacts')
    await router.isReady()

    expect(router.currentRoute.value.name).toBe('login')
  })

  it('allows authenticated users to open contacts', async () => {
    setSession({ access_token: 'valid-token', user: { id: 1, name: 'Ada', email: 'ada@example.com' } })

    await router.push('/contacts')
    await router.isReady()

    expect(router.currentRoute.value.name).toBe('contacts')
  })
})
