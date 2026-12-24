<script setup>
defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    default: 'Are you sure?',
  },
  message: {
    type: String,
    default: 'This action cannot be undone.',
  },
  confirmLabel: {
    type: String,
    default: 'Delete',
  },
  loading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['confirm', 'cancel'])
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="dialog-backdrop"
      role="presentation"
      @click.self="emit('cancel')"
      @keydown.esc="emit('cancel')"
    >
      <section
        class="confirm-dialog"
        role="dialog"
        aria-modal="true"
        :aria-label="title"
      >
        <span class="dialog-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 3.5 21 20H3l9-16.5Z" />
            <path d="M12 9v4.5m0 3.2v.1" />
          </svg>
        </span>
        <h2>{{ title }}</h2>
        <p>{{ message }}</p>
        <div class="dialog-actions">
          <button class="button button--secondary" type="button" @click="emit('cancel')">
            Cancel
          </button>
          <button
            class="button button--danger"
            type="button"
            :disabled="loading"
            @click="emit('confirm')"
          >
            {{ loading ? 'Deleting…' : confirmLabel }}
          </button>
        </div>
      </section>
    </div>
  </Teleport>
</template>
