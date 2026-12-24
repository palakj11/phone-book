<script setup>
import { reactive, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { registerUser, getApiErrorMessage } from '../services/api'
import { setSession } from '../services/auth'
import { notify } from '../services/notifications'

const router = useRouter()
const loading = ref(false)
const errorMessage = ref('')
const form = reactive({ name: '', email: '', password: '' })

async function submit() {
  loading.value = true
  errorMessage.value = ''
  try {
    const session = await registerUser({
      name: form.name.trim(),
      email: form.email.trim(),
      password: form.password,
    })
    setSession(session)
    notify('Account created.')
    await router.push('/contacts')
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'Could not create account.')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="page-view form-view">
    <header class="page-heading form-heading">
      <div>
        <p class="eyebrow">GET STARTED</p>
        <h1>Create account<span class="heading-period">.</span></h1>
        <p class="page-subtitle">Register to keep your contacts private and synced.</p>
      </div>
    </header>

    <div class="form-panel">
      <div class="panel-heading">
        <span class="panel-heading-icon" aria-hidden="true">✦</span>
        <div>
          <h2>Your account</h2>
          <p>A name, email, and password is all you need.</p>
        </div>
      </div>
      <div v-if="errorMessage" class="form-alert" role="alert">{{ errorMessage }}</div>
      <form class="contact-form" novalidate @submit.prevent="submit">
        <div class="form-grid">
          <label class="form-field form-field--wide" for="register-name">
            <span>Full name <span class="required-mark">*</span></span>
            <input id="register-name" v-model="form.name" type="text" autocomplete="name" required placeholder="Your name" />
          </label>
          <label class="form-field form-field--wide" for="register-email">
            <span>Email address <span class="required-mark">*</span></span>
            <input id="register-email" v-model="form.email" type="email" autocomplete="email" required placeholder="you@example.com" />
          </label>
          <label class="form-field form-field--wide" for="register-password">
            <span>Password <span class="required-mark">*</span></span>
            <input id="register-password" v-model="form.password" type="password" autocomplete="new-password" minlength="8" required placeholder="At least 8 characters" />
          </label>
        </div>
        <div class="form-footer">
          <p>Already have an account? <RouterLink class="text-link" to="/login">Log in</RouterLink></p>
          <button class="button button--primary" type="submit" :disabled="loading">
            <span v-if="loading" class="button-spinner" aria-hidden="true"></span>
            {{ loading ? 'Creating…' : 'Create account' }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>
