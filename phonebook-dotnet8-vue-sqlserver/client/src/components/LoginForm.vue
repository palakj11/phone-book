<script setup>
import { reactive } from 'vue'

const emit = defineEmits(['login'])
const props = defineProps({
  submitting: { type: Boolean, default: false },
  error: { type: String, default: '' },
})

const form = reactive({ username: '', password: '' })
const localError = reactive({ message: '' })

function submit() {
  localError.message = ''
  if (!form.username.trim() || !form.password) {
    localError.message = 'Username and password are required.'
    return
  }
  emit('login', { username: form.username.trim(), password: form.password })
}
</script>

<template>
  <section class="card login-card">
    <div class="form-header">
      <div>
        <p class="eyebrow">Secure access</p>
        <h2>Sign in</h2>
        <p class="muted">Log in to manage phonebook contacts.</p>
      </div>
    </div>

    <div v-if="error || localError.message" class="banner banner-error" role="alert">
      {{ error || localError.message }}
    </div>

    <form class="form-grid" @submit.prevent="submit" novalidate>
      <label class="field">
        <span>Username <span class="req">*</span></span>
        <input v-model="form.username" type="text" maxlength="100" autocomplete="username" placeholder="admin" />
      </label>

      <label class="field">
        <span>Password <span class="req">*</span></span>
        <input v-model="form.password" type="password" maxlength="200" autocomplete="current-password" placeholder="Enter password" />
      </label>

      <div class="form-actions">
        <button class="btn-primary" type="submit" :disabled="submitting">
          {{ submitting ? 'Signing in…' : 'Sign in' }}
        </button>
      </div>
    </form>

    <p class="muted hint">Default demo credentials: <code>admin</code> / <code>Admin@123</code></p>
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
