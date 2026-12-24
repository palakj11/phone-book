<script setup>
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import ContactForm from '../components/ContactForm.vue'
import { createContact, getApiErrorMessage } from '../services/api'
import { notify } from '../services/notifications'

const router = useRouter()
const loading = ref(false)
const errorMessage = ref('')

async function saveContact(data) {
  loading.value = true
  errorMessage.value = ''
  try {
    await createContact(data)
    notify('Contact added successfully.')
    await router.push('/contacts')
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'Could not save this contact.')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="page-view form-view">
    <RouterLink class="back-link" to="/contacts">
      <span aria-hidden="true">←</span> Back to contacts
    </RouterLink>
    <header class="page-heading form-heading">
      <div>
        <p class="eyebrow">GROW YOUR CIRCLE</p>
        <h1>Add a contact<span class="heading-period">.</span></h1>
        <p class="page-subtitle">Save someone new to your address book.</p>
      </div>
    </header>

    <div class="form-panel">
      <div class="panel-heading">
        <span class="panel-heading-icon" aria-hidden="true">✦</span>
        <div>
          <h2>Contact information</h2>
          <p>Add the details you want to remember.</p>
        </div>
      </div>
      <div v-if="errorMessage" class="form-alert" role="alert">{{ errorMessage }}</div>
      <ContactForm :loading="loading" submit-label="Save contact" @submit="saveContact" />
    </div>
  </section>
</template>
