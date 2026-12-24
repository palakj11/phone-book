<script setup>
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { loginUser, getApiErrorMessage } from '../services/api'
import { clearSession, setSession } from '../services/auth'
import { notify } from '../services/notifications'

const router = useRouter()
const loading = ref(false)
const errorMessage = ref('')
const form = reactive({ email: '', password: '' })

async function submit() {
  loading.value = true
  errorMessage.value = ''
  // A login attempt switches accounts. Drop the previous session first so a
  // failed attempt cannot leave the previous user's profile in the sidebar.
  clearSession()
  try {
    const session = await loginUser({
      email: form.email.trim(),
      password: form.password,
    })
    setSession(session)
    notify('Welcome back.')
    await router.push('/contacts')
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'Could not log in.')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="page-view form-view">
    <header class="page-heading form-heading">
      <div>
        <p class="eyebrow">WELCOME BACK</p>
        <h1>Log in<span class="heading-period">.</span></h1>
        <p class="page-subtitle">Sign in to access your contacts.</p>
      </div>
    </header>

    <div class="form-panel">
      <div class="panel-heading">
        <span class="panel-heading-icon" aria-hidden="true">✦</span>
        <div>
          <h2>Account access</h2>
          <p>Use the email and password you registered with.</p>
        </div>
      </div>
      <div v-if="errorMessage" class="form-alert" role="alert">{{ errorMessage }}</div>
      <form class="contact-form" novalidate @submit.prevent="submit">
        <div class="form-grid">
          <label class="form-field form-field--wide" for="login-email">
            <span>Email address <span class="required-mark">*</span></span>
            <input id="login-email" v-model="form.email" type="email" autocomplete="email" required placeholder="you@example.com" />
          </label>
          <label class="form-field form-field--wide" for="login-password">
            <span>Password <span class="required-mark">*</span></span>
            <input id="login-password" v-model="form.password" type="password" autocomplete="current-password" required placeholder="Your password" />
          </label>
        </div>
        <div class="form-footer">
          <p>New here? <RouterLink class="text-link" to="/register">Create an account</RouterLink></p>
          <button class="button button--primary" type="submit" :disabled="loading">
            <span v-if="loading" class="button-spinner" aria-hidden="true"></span>
            {{ loading ? 'Signing in…' : 'Log in' }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>
