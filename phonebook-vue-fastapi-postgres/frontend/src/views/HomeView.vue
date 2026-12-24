<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { getApiErrorMessage, getContacts } from '../services/api'

const contacts = ref([])
const loading = ref(true)
const errorMessage = ref('')
const contactCount = computed(() => contacts.value.length)

onMounted(async () => {
  try {
    contacts.value = await getContacts()
  } catch (error) {
    errorMessage.value = getApiErrorMessage(error, 'Could not load your contacts.')
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <section class="page-view dashboard-view">
    <header class="page-heading dashboard-heading">
      <div>
        <p class="eyebrow">YOUR WORKSPACE</p>
        <h1>Good to see you<span class="heading-period">.</span></h1>
        <p class="page-subtitle">A little more organized, one connection at a time.</p>
      </div>
      <RouterLink class="button button--primary" to="/contacts/add">
        <span class="button-plus" aria-hidden="true">+</span>
        Add contact
      </RouterLink>
    </header>

    <div class="dashboard-grid">
      <article class="stat-card">
        <div class="stat-card-top">
          <span class="stat-icon stat-icon--purple" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <circle cx="9" cy="8" r="3" />
              <path d="M3.8 19v-1.3A4.7 4.7 0 0 1 8.5 13h1a4.7 4.7 0 0 1 4.7 4.7V19H3.8Z" />
              <path d="M16 5.2a3 3 0 0 1 0 5.7M17 13.3a4.4 4.4 0 0 1 3.2 4.3V19h-3" />
            </svg>
          </span>
          <span class="stat-label">TOTAL CONTACTS</span>
        </div>
        <p v-if="loading" class="stat-value stat-value--loading" aria-label="Loading contacts">—</p>
        <p v-else-if="errorMessage" class="stat-value stat-value--error">—</p>
        <p v-else class="stat-value">{{ contactCount }}</p>
        <RouterLink class="stat-link" to="/contacts">
          View all contacts <span aria-hidden="true">→</span>
        </RouterLink>
      </article>

      <article class="welcome-card">
        <div class="welcome-copy">
          <span class="welcome-kicker">A calmer way to keep in touch</span>
          <h2>Every important connection, right where you need it.</h2>
          <p>Save the details that matter and find anyone in a moment.</p>
          <RouterLink class="text-link" to="/contacts/add">
            Add your first contact <span aria-hidden="true">→</span>
          </RouterLink>
        </div>
        <div class="welcome-art" aria-hidden="true">
          <span class="art-orbit art-orbit--one"></span>
          <span class="art-orbit art-orbit--two"></span>
          <span class="art-person art-person--one">A</span>
          <span class="art-person art-person--two">J</span>
          <span class="art-person art-person--three">M</span>
          <span class="art-sparkle">✦</span>
        </div>
      </article>
    </div>

    <div v-if="errorMessage" class="inline-alert" role="alert">
      <span>{{ errorMessage }}</span>
      <RouterLink to="/contacts">Open contacts</RouterLink>
    </div>

    <section class="dashboard-tip">
      <span class="tip-icon" aria-hidden="true">✦</span>
      <div>
        <h2>Keep your circle close</h2>
        <p>Search your contacts by name or phone number whenever you need them.</p>
      </div>
      <RouterLink class="button button--secondary" to="/contacts">Browse contacts</RouterLink>
    </section>
  </section>
</template>
