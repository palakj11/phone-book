<script setup>
import { onMounted, ref } from 'vue'
import {
  clearAuthSession,
  createContact,
  deleteContact,
  fetchContacts,
  fetchMe,
  getAuthToken,
  getStoredUser,
  login as apiLogin,
  register as apiRegister,
  setAuthSession,
  updateContact,
} from './api/contacts'
import ContactForm from './components/ContactForm.vue'
import ContactList from './components/ContactList.vue'
import LoginForm from './components/LoginForm.vue'
import PaginationControls from './components/PaginationControls.vue'
import SearchBox from './components/SearchBox.vue'

const pageSize = 10

const authUser = ref(getStoredUser())
const isAuthenticated = ref(false)
const authChecking = ref(true)
const authError = ref('')
const authSubmitting = ref(false)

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
    if (err.status === 401) {
      handleSessionExpired()
      return
    }
    error.value = err.message || 'Failed to load contacts.'
  } finally {
    loading.value = false
  }
}

function handleSessionExpired() {
  isAuthenticated.value = false
  authUser.value = null
  clearAuthSession()
  contacts.value = []
  showForm.value = false
  notice.value = ''
  error.value = 'Your session expired. Please sign in again.'
}

async function restoreSession() {
  const token = getAuthToken()
  if (!token) {
    authChecking.value = false
    return
  }
  try {
    const me = await fetchMe()
    authUser.value = { username: me.username, displayName: me.displayName }
    isAuthenticated.value = true
    await loadContacts(1)
  } catch {
    clearAuthSession()
    authUser.value = null
    isAuthenticated.value = false
  } finally {
    authChecking.value = false
  }
}

async function handleLogin(credentials) {
  authSubmitting.value = true
  authError.value = ''
  error.value = ''
  try {
    const auth = await apiLogin(credentials.username, credentials.password)
    setAuthSession(auth)
    authUser.value = { username: auth.username, displayName: auth.displayName }
    isAuthenticated.value = true
    notice.value = `Welcome, ${auth.displayName || auth.username}.`
    await loadContacts(1)
  } catch (err) {
    authError.value = err.message || 'Login failed.'
  } finally {
    authSubmitting.value = false
  }
}

async function handleRegister(payload) {
  authSubmitting.value = true
  authError.value = ''
  error.value = ''
  try {
    const auth = await apiRegister(payload.displayName, payload.username, payload.password)
    setAuthSession(auth)
    authUser.value = { username: auth.username, displayName: auth.displayName }
    isAuthenticated.value = true
    notice.value = `Account created. Welcome, ${auth.displayName || auth.username}.`
    await loadContacts(1)
  } catch (err) {
    authError.value = err.message || 'Registration failed.'
  } finally {
    authSubmitting.value = false
  }
}

function logout() {
  clearAuthSession()
  authUser.value = null
  isAuthenticated.value = false
  contacts.value = []
  showForm.value = false
  editingContact.value = null
  searchInput.value = ''
  appliedSearch.value = ''
  currentPage.value = 1
  totalCount.value = 0
  totalPages.value = 1
  error.value = ''
  notice.value = 'You have been signed out.'
  authError.value = ''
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
    if (err.status === 401) {
      handleSessionExpired()
      return
    }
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
    if (err.status === 401) {
      handleSessionExpired()
      return
    }
    error.value = err.message || 'Failed to delete contact.'
  } finally {
    busyId.value = null
  }
}

onMounted(() => restoreSession())
</script>

<template>
  <main class="container">
    <header class="header">
      <div>
        <h1>Phonebook</h1>
        <p>ASP.NET Core 8 · ADO.NET stored procedures · Vue 3 SPA</p>
      </div>
      <div class="header-actions">
        <template v-if="isAuthenticated">
          <span class="user-badge" :title="authUser?.username">
            Signed in as <strong>{{ authUser?.displayName || authUser?.username }}</strong>
          </span>
          <button class="btn-secondary" type="button" @click="logout">Sign out</button>
          <button class="btn-primary" type="button" @click="openCreate">+ Add contact</button>
        </template>
      </div>
    </header>

    <div v-if="error" class="banner banner-error" role="alert">{{ error }}</div>
    <div v-if="notice" class="banner banner-success" role="status">{{ notice }}</div>

    <div v-if="authChecking" class="card muted-state">Checking session…</div>

    <LoginForm
      v-else-if="!isAuthenticated"
      :submitting="authSubmitting"
      :error="authError"
      @login="handleLogin"
      @register="handleRegister"
    />

    <template v-else>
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
    </template>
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

.header-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
}

.user-badge {
  font-size: 0.88rem;
  color: #4b5563;
  background: #f3f4f6;
  padding: 0.45rem 0.75rem;
  border-radius: 0.5rem;
}

.toolbar {
  display: flex;
  margin-bottom: 1rem;
}

.muted-state {
  color: #6b7280;
  text-align: center;
  padding: 2rem;
}
</style>
