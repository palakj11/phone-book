<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import { deleteContact, getApiErrorMessage, getContactById } from '../services/api'
import { notify } from '../services/notifications'

const route = useRoute()
const router = useRouter()
const contact = ref(null)
const loading = ref(true)
const deleting = ref(false)
const showDeleteDialog = ref(false)
const errorMessage = ref('')
const formattedDate = computed(() => {
  if (!contact.value?.created_at) return '—'
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(contact.value.created_at))
})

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

async function confirmDelete() {
  if (!contact.value) return
  deleting.value = true
  try {
    await deleteContact(contact.value.id)
    notify('Contact deleted.')
    await router.push('/contacts')
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'Could not delete this contact.')
    showDeleteDialog.value = false
  } finally {
    deleting.value = false
  }
}

watch(() => route.params.id, loadContact)
onMounted(loadContact)
</script>

<template>
  <section class="page-view detail-view">
    <RouterLink class="back-link" to="/contacts">
      <span aria-hidden="true">←</span> Back to contacts
    </RouterLink>

    <div v-if="loading" class="loading-state detail-loading" role="status">
      <span class="spinner" aria-hidden="true"></span>
      <span>Loading contact…</span>
    </div>

    <div v-else-if="errorMessage && !contact" class="detail-error">
      <div class="inline-alert" role="alert">{{ errorMessage }}</div>
      <RouterLink class="button button--secondary" to="/contacts">Return to contacts</RouterLink>
    </div>

    <template v-else-if="contact">
      <header class="page-heading detail-heading">
        <div>
          <p class="eyebrow">CONTACT DETAILS · #{{ contact.id }}</p>
          <h1>{{ contact.name }}<span class="heading-period">.</span></h1>
          <p class="page-subtitle">Added {{ formattedDate }}</p>
        </div>
        <div class="heading-actions">
          <RouterLink
            class="button button--secondary"
            :to="{ name: 'contact-edit', params: { id: contact.id } }"
          >
            Edit contact
          </RouterLink>
          <button class="button button--danger-soft" type="button" @click="showDeleteDialog = true">
            Delete
          </button>
        </div>
      </header>

      <div v-if="errorMessage" class="inline-alert" role="alert">{{ errorMessage }}</div>

      <section class="detail-card">
        <div class="detail-profile">
          <span class="avatar avatar--large" aria-hidden="true">
            {{ contact.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() }}
          </span>
          <div>
            <p class="eyebrow">PHONEBOOK CONTACT</p>
            <h2>{{ contact.name }}</h2>
            <span class="detail-id">Contact ID {{ contact.id }}</span>
          </div>
        </div>
        <dl class="detail-fields">
          <div>
            <dt>Phone number</dt>
            <dd><a :href="`tel:${contact.phone_number}`">{{ contact.phone_number }}</a></dd>
          </div>
          <div>
            <dt>Email address</dt>
            <dd>
              <a v-if="contact.email" :href="`mailto:${contact.email}`">{{ contact.email }}</a>
              <span v-else class="muted-value">Not provided</span>
            </dd>
          </div>
          <div>
            <dt>Address</dt>
            <dd>{{ contact.address || 'Not provided' }}</dd>
          </div>
          <div>
            <dt>Date added</dt>
            <dd>{{ formattedDate }}</dd>
          </div>
        </dl>
      </section>
    </template>

    <ConfirmDialog
      :open="showDeleteDialog"
      title="Delete this contact?"
      :message="contact ? `${contact.name} will be removed from your address book.` : ''"
      :loading="deleting"
      @cancel="showDeleteDialog = false"
      @confirm="confirmDelete"
    />
  </section>
</template>
