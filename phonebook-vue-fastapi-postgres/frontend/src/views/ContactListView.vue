<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import ConfirmDialog from '../components/ConfirmDialog.vue'
import ContactCard from '../components/ContactCard.vue'
import SearchBar from '../components/SearchBar.vue'
import {
  deleteContact,
  getApiErrorMessage,
  getContacts,
} from '../services/api'
import { notify } from '../services/notifications'

const contacts = ref([])
const searchQuery = ref('')
const loading = ref(true)
const errorMessage = ref('')
const selectedContact = ref(null)
const deleting = ref(false)

const filteredContacts = computed(() => {
  const query = searchQuery.value.trim().toLocaleLowerCase()
  if (!query) return contacts.value
  const phoneQuery = query.replace(/[\s()-]/g, '')

  return contacts.value.filter((contact) => {
    const nameMatches = contact.name.toLocaleLowerCase().includes(query)
    const phoneMatches =
      Boolean(phoneQuery) &&
      contact.phone_number.toLocaleLowerCase().includes(phoneQuery)
    return nameMatches || phoneMatches
  })
})

async function loadContacts() {
  loading.value = true
  errorMessage.value = ''
  try {
    contacts.value = await getContacts()
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'Could not load contacts.')
  } finally {
    loading.value = false
  }
}

function askToDelete(contact) {
  selectedContact.value = contact
}

async function confirmDelete() {
  if (!selectedContact.value) return
  deleting.value = true
  try {
    await deleteContact(selectedContact.value.id)
    contacts.value = contacts.value.filter(
      (contact) => contact.id !== selectedContact.value.id,
    )
    notify('Contact deleted.')
    selectedContact.value = null
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'Could not delete this contact.')
  } finally {
    deleting.value = false
  }
}

onMounted(loadContacts)
</script>

<template>
  <section class="page-view contacts-view">
    <header class="page-heading">
      <div>
        <p class="eyebrow">YOUR ADDRESS BOOK</p>
        <h1>All contacts<span class="heading-period">.</span></h1>
        <p class="page-subtitle">Everyone you want to keep close, in one place.</p>
      </div>
      <RouterLink class="button button--primary" to="/contacts/add">
        <span class="button-plus" aria-hidden="true">+</span>
        Add contact
      </RouterLink>
    </header>

    <section class="contacts-panel" aria-label="Contacts">
      <div class="contacts-toolbar">
        <div class="contacts-count">
          <h2>Contacts <span>{{ contacts.length }}</span></h2>
          <p>Manage your personal connections</p>
        </div>
        <SearchBar v-model="searchQuery" />
      </div>

      <div v-if="errorMessage" class="inline-alert" role="alert">
        <span>{{ errorMessage }}</span>
        <button class="text-button" type="button" @click="loadContacts">Try again</button>
      </div>

      <div v-if="loading" class="loading-state" role="status">
        <span class="spinner" aria-hidden="true"></span>
        <span>Loading your contacts…</span>
      </div>

      <div v-else-if="!errorMessage && contacts.length === 0" class="empty-state">
        <span class="empty-illustration" aria-hidden="true">
          <svg viewBox="0 0 64 64">
            <rect x="14" y="10" width="38" height="46" rx="8" />
            <circle cx="31" cy="27" r="7" />
            <path d="M20 46c0-6 5-10 11-10s11 4 11 10" />
            <path d="M9 20v30a6 6 0 0 0 6 6" />
          </svg>
        </span>
        <h3>Your address book starts here</h3>
        <p>Add your first contact and keep their details close at hand.</p>
        <RouterLink class="button button--primary" to="/contacts/add">Add your first contact</RouterLink>
      </div>

      <div
        v-else-if="!errorMessage && filteredContacts.length === 0"
        class="empty-state empty-state--compact"
      >
        <h3>No matches found</h3>
        <p>Try a different name or phone number.</p>
        <button class="text-button" type="button" @click="searchQuery = ''">Clear search</button>
      </div>

      <template v-else-if="!loading && !errorMessage">
        <div class="contact-list-header" aria-hidden="true">
          <span>CONTACT</span>
          <span>PHONE</span>
          <span>EMAIL</span>
          <span>ADDRESS</span>
          <span>ADDED</span>
          <span></span>
        </div>
        <div class="contact-list">
          <ContactCard
            v-for="contact in filteredContacts"
            :key="contact.id"
            :contact="contact"
            @delete="askToDelete"
          />
        </div>
      </template>
    </section>

    <ConfirmDialog
      :open="Boolean(selectedContact)"
      title="Delete this contact?"
      :message="selectedContact ? `${selectedContact.name} will be removed from your address book.` : ''"
      :loading="deleting"
      @cancel="selectedContact = null"
      @confirm="confirmDelete"
    />
  </section>
</template>
