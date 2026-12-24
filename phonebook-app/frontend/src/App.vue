<script setup>
import Navbar from './components/Navbar.vue'
import { dismissNotification, notifications } from './services/notifications'
</script>

<template>
  <div class="app-shell">
    <Navbar />
    <main id="main-content" class="main-content">
      <RouterView v-slot="{ Component }">
        <Transition name="page" mode="out-in">
          <component :is="Component" />
        </Transition>
      </RouterView>
    </main>
  </div>

  <div class="toast-stack" aria-live="polite" aria-atomic="false">
    <div
      v-for="notification in notifications"
      :key="notification.id"
      class="toast"
      :class="`toast--${notification.type}`"
      role="status"
    >
      <span class="toast-indicator" aria-hidden="true"></span>
      <p>{{ notification.message }}</p>
      <button
        class="toast-dismiss"
        type="button"
        aria-label="Dismiss notification"
        @click="dismissNotification(notification.id)"
      >
        ×
      </button>
    </div>
  </div>
</template>
