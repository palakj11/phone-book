<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

const props = defineProps({
  contact: {
    type: Object,
    required: true,
  },
})

defineEmits(['delete'])

const initials = computed(() =>
  props.contact.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase(),
)

const createdDate = computed(() => {
  if (!props.contact.created_at) return '—'
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(props.contact.created_at))
})
</script>

<template>
  <article class="contact-card">
    <div class="contact-person">
      <span class="avatar" aria-hidden="true">{{ initials }}</span>
      <div class="contact-person-copy">
        <RouterLink
          class="contact-name"
          :to="{ name: 'contact-detail', params: { id: contact.id } }"
        >
          {{ contact.name }}
        </RouterLink>
        <span class="contact-id">Contact #{{ contact.id }}</span>
      </div>
    </div>

    <div class="contact-field">
      <span class="mobile-field-label">Phone</span>
      <a :href="`tel:${contact.phone_number}`">{{ contact.phone_number }}</a>
    </div>

    <div class="contact-field contact-email">
      <span class="mobile-field-label">Email</span>
      <a v-if="contact.email" :href="`mailto:${contact.email}`">{{ contact.email }}</a>
      <span v-else class="muted-value">Not provided</span>
    </div>

    <div class="contact-field contact-address">
      <span class="mobile-field-label">Address</span>
      <span>{{ contact.address || 'Not provided' }}</span>
    </div>

    <div class="contact-field contact-date">
      <span class="mobile-field-label">Added</span>
      <span>{{ createdDate }}</span>
    </div>

    <div class="contact-actions">
      <RouterLink
        class="icon-button"
        :to="{ name: 'contact-edit', params: { id: contact.id } }"
        :aria-label="`Edit ${contact.name}`"
        title="Edit contact"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m14 5 5 5M4 20l4.2-.8L19 8.4 15.6 5 4.8 15.8 4 20Z" />
        </svg>
      </RouterLink>
      <button
        class="icon-button icon-button--danger"
        type="button"
        :aria-label="`Delete ${contact.name}`"
        title="Delete contact"
        @click="$emit('delete', contact)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4.5 7h15M9 7V4.5h6V7m-8 0 .8 13h8.4L17 7m-5 3.3v6.2m-3-6.2v6.2m6-6.2v6.2" />
        </svg>
      </button>
    </div>
  </article>
</template>
