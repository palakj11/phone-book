<script setup>
import { onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import ContactForm from '../components/ContactForm.vue'
import { getApiErrorMessage, getContactById, updateContact } from '../services/api'
import { notify } from '../services/notifications'

const route = useRoute()
const router = useRouter()
const contact = ref(null)
const loading = ref(true)
const saving = ref(false)
const errorMessage = ref('')

async function loadContact() {
  loading.value = true
  errorMessage.value = ''
  try {
    contact.value = await getContactById(route.params.id)
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'Could not load this contact.')
  } finally {
    loading.value = false
  }
}

async function saveContact(data) {
  if (!contact.value) return
  saving.value = true
  errorMessage.value = ''
  try {
    await updateContact(contact.value.id, data)
    notify('Contact updated successfully.')
    await router.push({ name: 'contact-detail', params: { id: contact.value.id } })
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'Could not update this contact.')
  } finally {
    saving.value = false
  }
}

watch(() => route.params.id, loadContact)
onMounted(loadContact)
</script>

<template>
  <section class="page-view form-view">
    <RouterLink
      class="back-link"
      :to="contact ? { name: 'contact-detail', params: { id: contact.id } } : '/contacts'"
    >
      <span aria-hidden="true">←</span> Back to contact
    </RouterLink>
    <header class="page-heading form-heading">
      <div>
        <p class="eyebrow">UPDATE YOUR ADDRESS BOOK</p>
        <h1>Edit contact<span class="heading-period">.</span></h1>
        <p class="page-subtitle">Make a change to this contact's details.</p>
      </div>
    </header>

    <div v-if="loading" class="loading-state form-loading" role="status">
      <span class="spinner" aria-hidden="true"></span>
      <span>Loading contact…</span>
    </div>
    <div v-else-if="errorMessage && !contact" class="inline-alert" role="alert">
      {{ errorMessage }}
    </div>
    <div v-else-if="contact" class="form-panel">
      <div class="panel-heading">
        <span class="panel-heading-icon" aria-hidden="true">✦</span>
        <div>
          <h2>{{ contact.name }}</h2>
          <p>Contact #{{ contact.id }}</p>
        </div>
      </div>
      <div v-if="errorMessage" class="form-alert" role="alert">{{ errorMessage }}</div>
      <ContactForm
        :initial-contact="contact"
        :loading="saving"
        submit-label="Save changes"
        @submit="saveContact"
      />
    </div>
  </section>
</template>
