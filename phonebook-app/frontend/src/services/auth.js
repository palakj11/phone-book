import { readonly, ref } from 'vue'

export const TOKEN_KEY = 'phonebook_token'
const LEGACY_USER_KEY = 'phonebook_user'
const currentUser = ref(null)

if (typeof window !== 'undefined') {
  // User profiles are restored from /auth/me, not from a second persisted cache.
  localStorage.removeItem(LEGACY_USER_KEY)
  window.addEventListener('storage', (event) => {
    if (event.key === TOKEN_KEY) {
      currentUser.value = null
    }
  })
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setSession({ access_token, user }) {
  localStorage.setItem(TOKEN_KEY, access_token)
  localStorage.removeItem(LEGACY_USER_KEY)
  currentUser.value = user
}

export function clearSession() {
  currentUser.value = null
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(LEGACY_USER_KEY)
}

export function setCurrentUser(user) {
  currentUser.value = user
}

export function useAuth() {
  return { user: readonly(currentUser) }
}

export function isAuthenticated() {
  return Boolean(getToken() && currentUser.value)
}
