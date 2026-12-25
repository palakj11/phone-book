<script setup>
import { reactive, ref } from 'vue'

const emit = defineEmits(['login', 'register'])
const props = defineProps({
  submitting: { type: Boolean, default: false },
  error: { type: String, default: '' },
})

const mode = ref('login') // 'login' | 'register'
const form = reactive({ displayName: '', username: '', password: '', confirmPassword: '' })
const localError = reactive({ message: '' })

function switchMode(next) {
  mode.value = next
  localError.message = ''
  form.password = ''
  form.confirmPassword = ''
}

function submit() {
  localError.message = ''
  const username = form.username.trim()
  const password = form.password

  if (!username || !password) {
    localError.message = 'Username and password are required.'
    return
  }

  if (mode.value === 'register') {
    const displayName = form.displayName.trim()
    if (!displayName) {
      localError.message = 'Display name is required.'
      return
    }
    if (username.length < 3) {
      localError.message = 'Username must be at least 3 characters.'
      return
    }
    if (password.length < 6) {
      localError.message = 'Password must be at least 6 characters.'
      return
    }
    if (password !== form.confirmPassword) {
      localError.message = 'Passwords do not match.'
      return
    }
    emit('register', { displayName, username, password })
    return
  }

  emit('login', { username, password })
}
</script>

<template>
  <section class="card login-card">
    <div class="form-header">
      <div>
        <p class="eyebrow">Secure access</p>
        <h2>{{ mode === 'login' ? 'Sign in' : 'Create account' }}</h2>
        <p class="muted">
          {{ mode === 'login'
            ? 'Log in to manage phonebook contacts.'
            : 'Create an account to start managing contacts.' }}
        </p>
      </div>
    </div>

    <div class="mode-switch" role="tablist" aria-label="Authentication mode">
      <button type="button" :class="['mode-btn', { active: mode === 'login' }]" @click="switchMode('login')">Sign in</button>
      <button type="button" :class="['mode-btn', { active: mode === 'register' }]" @click="switchMode('register')">Create account</button>
    </div>

    <div v-if="error || localError.message" class="banner banner-error" role="alert">
      {{ error || localError.message }}
    </div>

    <form class="form-grid" @submit.prevent="submit" novalidate>
      <label v-if="mode === 'register'" class="field">
        <span>Display name <span class="req">*</span></span>
        <input v-model="form.displayName" type="text" maxlength="150" autocomplete="name" placeholder="Your name" />
      </label>

      <label class="field">
        <span>Username <span class="req">*</span></span>
        <input v-model="form.username" type="text" maxlength="100" autocomplete="username" placeholder="e.g. admin" />
      </label>

      <label class="field">
        <span>Password <span class="req">*</span></span>
        <input
          v-model="form.password"
          type="password"
          maxlength="200"
          :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
          placeholder="Enter password"
        />
      </label>

      <label v-if="mode === 'register'" class="field">
        <span>Confirm password <span class="req">*</span></span>
        <input v-model="form.confirmPassword" type="password" maxlength="200" autocomplete="new-password" placeholder="Re-enter password" />
      </label>

      <div class="form-actions">
        <button class="btn-primary" type="submit" :disabled="submitting">
          {{ submitting ? (mode === 'login' ? 'Signing in…' : 'Creating account…') : (mode === 'login' ? 'Sign in' : 'Create account') }}
        </button>
      </div>
    </form>

    <p class="muted hint" v-if="mode === 'login'">
      Default demo credentials: <code>admin</code> / <code>Admin@123</code>
    </p>
    <p class="muted hint" v-else>
      Password must be at least 6 characters. You’ll be signed in automatically.
    </p>
  </section>
</template>

<style scoped>
.login-card { max-width: 520px; margin: 2rem auto 0; }
.eyebrow { margin: 0 0 0.25rem; font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #6b7280; }
.form-header { margin-bottom: 1rem; }
h2 { margin: 0; font-size: 1.4rem; }
.muted { color: #6b7280; margin: 0.35rem 0 0; font-size: 0.9rem; }
.hint { margin-top: 1rem; font-size: 0.82rem; }
.req { color: #dc2626; }
.mode-switch { display: inline-flex; gap: 0.25rem; background: #f3f4f6; padding: 0.25rem; border-radius: 0.6rem; margin-bottom: 0.25rem; }
.mode-btn { border: 0; background: transparent; padding: 0.55rem 0.9rem; border-radius: 0.45rem; font: inherit; font-size: 0.88rem; color: #4b5563; cursor: pointer; }
.mode-btn.active { background: #fff; color: #111827; font-weight: 600; box-shadow: 0 1px 2px rgba(0,0,0,0.06); }
.form-grid { display: grid; gap: 0.9rem; margin-top: 1rem; }
.field { display: flex; flex-direction: column; gap: 0.35rem; font-size: 0.9rem; font-weight: 600; color: #374151; }
.field input {
  width: 100%; padding: 0.7rem 0.85rem; border: 1px solid #d1d5db; border-radius: 0.5rem;
  font: inherit; font-weight: 400; color: #111827; background: #fff; box-sizing: border-box;
}
.field input:focus { outline: 2px solid #bfdbfe; border-color: #3b82f6; }
.form-actions { display: flex; gap: 0.75rem; align-items: center; margin-top: 0.25rem; }
code { background: #f3f4f6; padding: 0.1rem 0.35rem; border-radius: 0.25rem; }
</style>
