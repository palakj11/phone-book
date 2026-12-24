import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import { clearSession, getToken, setCurrentUser, TOKEN_KEY } from './services/auth'
import { getCurrentUser } from './services/api'
import './style.css'

async function restoreCurrentUser() {
  if (!getToken()) {
    setCurrentUser(null)
    return
  }

  try {
    setCurrentUser(await getCurrentUser())
  } catch {
    // An API failure must never leave a profile from a different token visible.
    clearSession()
  }
}

async function startApp() {
  await restoreCurrentUser()

  createApp(App).use(router).mount('#app')
}

window.addEventListener('storage', (event) => {
  if (event.key !== TOKEN_KEY) return
  if (!event.newValue) {
    clearSession()
    void router.replace({ name: 'login' })
    return
  }
  void restoreCurrentUser()
})

startApp()
