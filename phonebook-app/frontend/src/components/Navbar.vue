<script setup>
import { computed } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import phonebookMark from '../assets/phonebook-mark.svg'
import { clearSession, isAuthenticated, useAuth } from '../services/auth'

const router = useRouter()
const route = useRoute()
const { user: authUser } = useAuth()

const user = computed(() => {
  // Route changes re-check storage too, since localStorage itself is not reactive.
  route.fullPath
  return isAuthenticated() ? authUser.value : null
})

const links = [
  { to: '/', label: 'Dashboard', icon: 'dashboard' },
  { to: '/contacts', label: 'All contacts', icon: 'contacts' },
  { to: '/contacts/add', label: 'Add contact', icon: 'add' },
]

const initials = computed(() => {
  const words = user.value?.name?.trim().split(/\s+/).filter(Boolean) || []
  return words.slice(0, 2).map((word) => word[0].toUpperCase()).join('')
})

async function logout() {
  clearSession()
  await router.replace({ name: 'login' })
}
</script>

<template>
  <aside class="sidebar">
    <RouterLink class="brand" to="/" aria-label="Phonebook dashboard">
      <img :src="phonebookMark" alt="" width="40" height="40" />
      <span>
        <strong>phonebook</strong>
        <small>CONTACTS, CLEARLY</small>
      </span>
    </RouterLink>

    <p class="nav-caption">WORKSPACE</p>
    <nav class="side-navigation" aria-label="Main navigation">
      <template v-if="user">
        <RouterLink
          v-for="link in links"
          :key="link.to"
          :to="link.to"
          class="side-link"
          active-class="side-link--active"
        >
          <svg
            v-if="link.icon === 'dashboard'"
            class="side-link-icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
            <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
            <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
          </svg>
          <svg
            v-else-if="link.icon === 'contacts'"
            class="side-link-icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle cx="9" cy="8" r="3" />
            <path d="M3.8 19v-1.3A4.7 4.7 0 0 1 8.5 13h1a4.7 4.7 0 0 1 4.7 4.7V19H3.8Z" />
            <path d="M16 5.2a3 3 0 0 1 0 5.7M17 13.3a4.4 4.4 0 0 1 3.2 4.3V19h-3" />
          </svg>
          <svg
            v-else
            class="side-link-icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span>{{ link.label }}</span>
          <span v-if="link.icon === 'add'" class="nav-plus" aria-hidden="true">+</span>
        </RouterLink>
      </template>
      <template v-else>
        <RouterLink to="/login" class="side-link" active-class="side-link--active">
          <span>Log in</span>
        </RouterLink>
        <RouterLink to="/register" class="side-link" active-class="side-link--active">
          <span>Create account</span>
        </RouterLink>
      </template>
    </nav>

    <div class="sidebar-footer">
      <span v-if="user" class="sidebar-footer-mark" aria-label="Profile initials">{{ initials }}</span>
      <span v-else class="sidebar-footer-mark" aria-hidden="true">✦</span>
      <p v-if="user"><strong>{{ user.name }}</strong><br />{{ user.email }}</p>
      <p v-else><strong>Your people, in one place.</strong><br />Simple contact management.</p>
      <button v-if="user" class="text-button" type="button" style="margin-top:0.5rem" @click="logout">Log out</button>
    </div>
  </aside>
</template>
