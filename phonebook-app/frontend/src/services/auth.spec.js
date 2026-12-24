import { beforeEach, describe, expect, it } from 'vitest'
import { clearSession, getToken, isAuthenticated, setSession, useAuth } from './auth'

describe('auth session', () => {
  beforeEach(() => {
    clearSession()
  })

  it('clears the saved credentials and reactive profile on logout', () => {
    setSession({
      access_token: 'test-token',
      user: { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' },
    })

    expect(useAuth().user.value.name).toBe('Ada Lovelace')

    clearSession()

    expect(getToken()).toBeNull()
    expect(localStorage.getItem('phonebook_user')).toBeNull()
    expect(useAuth().user.value).toBeNull()
  })

  it('does not treat a token without a verified in-memory profile as authenticated', () => {
    localStorage.setItem('phonebook_token', 'unverified-token')

    expect(isAuthenticated()).toBe(false)
  })
})
