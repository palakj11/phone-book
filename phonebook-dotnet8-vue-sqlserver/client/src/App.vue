<script setup>
import { onMounted, ref } from 'vue'
import { createContact, deleteContact, fetchContacts, updateContact } from './api/contacts'
import ContactForm from './components/ContactForm.vue'
import ContactList from './components/ContactList.vue'
import PaginationControls from './components/PaginationControls.vue'
import SearchBox from './components/SearchBox.vue'

const pageSize = 10

const contacts = ref([])
const searchInput = ref('')
const appliedSearch = ref('')
const currentPage = ref(1)
const totalCount = ref(0)
const totalPages = ref(1)
const loading = ref(false)
const busyId = ref(null)
const saving = ref(false)
const error = ref('')
const notice = ref('')
const showForm = ref(false)
const editingContact = ref(null)

async function loadContacts(pageNumber = 1) {
  loading.value = true
  error.value = ''
  try {
    // The API returns a PagedResult with items, totalCount, currentPage,
    // pageSize, and totalPages; SQL Server only sends the requested page.
    const result = await fetchContacts(pageNumber, pageSize, appliedSearch.value)
    contacts.value = result.items || []
    totalCount.value = result.totalCount || 0
    currentPage.value = result.currentPage || 1
    totalPages.value = result.totalPages || 1
  } catch (err) {
    error.value = err.message || 'Failed to load contacts.'
  } finally {
    loading.value = false
  }
}

function applySearch() {
  appliedSearch.value = searchInput.value.trim()
  loadContacts(1)
}

function clearSearch() {
  searchInput.value = ''
  appliedSearch.value = ''
  loadContacts(1)
}

function openCreate() {
  editingContact.value = null
  error.value = ''
  notice.value = ''
  showForm.value = true
}

function openEdit(contact) {
  editingContact.value = contact
  error.value = ''
  notice.value = ''
  showForm.value = true
}

function cancelForm() {
  showForm.value = false
  editingContact.value = null
}

async function saveContact(payload) {
  saving.value = true
  error.value = ''
  const isEdit = Boolean(editingContact.value)
  try {
    if (isEdit) await updateContact(editingContact.value.id, payload)
    else await createContact(payload)

    showForm.value = false
    editingContact.value = null
    notice.value = isEdit ? 'Contact updated.' : 'Contact added.'
    await loadContacts(currentPage.value)
  } catch (err) {
    error.value = err.message || 'Failed to save contact.'
  } finally {
    saving.value = false
  }
}

async function removeContact(contact) {
  if (!window.confirm(`Delete "${contact.name}"?`)) return

  busyId.value = contact.id
  error.value = ''
  notice.value = ''
  try {
    await deleteContact(contact.id)
    notice.value = 'Contact deleted.'
    const targetPage =
      contacts.value.length === 1 && currentPage.value > 1
        ? currentPage.value - 1
        : currentPage.value
    await loadContacts(targetPage)
  } catch (err) {
    error.value = err.message || 'Failed to delete contact.'
  } finally {
    busyId.value = null
  }
}

onMounted(() => loadContacts(1))
</script>

<template>
  <main class="container">
    <header class="header">
      <div>
        <h1>Phonebook</h1>
        <p>ASP.NET Core 8 · ADO.NET stored procedures · Vue 3 SPA</p>
      </div>
      <button class="btn-primary" type="button" @click="openCreate">+ Add contact</button>
    </header>

    <div v-if="error" class="banner banner-error" role="alert">{{ error }}</div>
    <div v-if="notice" class="banner banner-success" role="status">{{ notice }}</div>

    <ContactForm
      v-if="showForm"
      :contact="editingContact"
      :submitting="saving"
      @save="saveContact"
      @cancel="cancelForm"
    />

    <div class="toolbar">
      <SearchBox
        v-model="searchInput"
        :busy="loading"
        @search="applySearch"
        @clear="clearSearch"
      />
    </div>

    <ContactList
      :contacts="contacts"
      :loading="loading"
      :busy-id="busyId"
      @edit="openEdit"
      @delete="removeContact"
    />

    <PaginationControls
      :current-page="currentPage"
      :total-pages="totalPages"
      :total-count="totalCount"
      :page-size="pageSize"
      @change="loadContacts"
    />
  </main>
</template>

<style scoped>
.container {
  max-width: 1100px;
  margin: 0 auto;
}

.header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.5rem;
}

h1 {
  margin: 0;
  font-size: 2rem;
  letter-spacing: -0.02em;
}

.header p {
  margin: 0.15rem 0 0;
  color: #6b7280;
  font-size: 0.9rem;
}

.toolbar {
  display: flex;
  margin-bottom: 1rem;
}
</style>
