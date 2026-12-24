<script setup>
import { reactive, watch } from 'vue'

const props = defineProps({
  initialContact: {
    type: Object,
    default: null,
  },
  submitLabel: {
    type: String,
    default: 'Save contact',
  },
  loading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['submit'])
const phonePattern = /^\+91[1-9]\d{9}$/
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const form = reactive({
  name: '',
  phone_number: '',
  email: '',
  address: '',
})
const errors = reactive({})

watch(
  () => props.initialContact,
  (contact) => {
    if (!contact) return
    form.name = contact.name ?? ''
    form.phone_number = contact.phone_number ?? ''
    form.email = contact.email ?? ''
    form.address = contact.address ?? ''
  },
  { immediate: true },
)

function validate() {
  Object.keys(errors).forEach((key) => delete errors[key])

  const name = form.name.trim()
  const phone = form.phone_number.trim().replace(/[\s()-]/g, '')
  const email = form.email.trim()

  if (!name) errors.name = 'Please enter a name.'
  else if (name.length > 255) errors.name = 'Name must be 255 characters or fewer.'

  if (!phone) errors.phone_number = 'Please enter a phone number.'
  else if (!phonePattern.test(phone)) {
    errors.phone_number = 'Use +91 followed by 10 digits, for example +919876543210.'
  }

  if (email && !emailPattern.test(email)) errors.email = 'Enter a valid email address.'

  return Object.keys(errors).length === 0
}

function handleSubmit() {
  if (!validate()) return

  emit('submit', {
    name: form.name.trim(),
    phone_number: form.phone_number.trim().replace(/[\s()-]/g, ''),
    email: form.email.trim() || null,
    address: form.address.trim() || null,
  })
}
</script>

<template>
  <form class="contact-form" novalidate @submit.prevent="handleSubmit">
    <div class="form-grid">
      <label class="form-field form-field--wide" for="contact-name">
        <span>Full name <span class="required-mark">*</span></span>
        <input
          id="contact-name"
          v-model="form.name"
          type="text"
          name="name"
          maxlength="255"
          autocomplete="name"
          placeholder="e.g. Alex Morgan"
          required
          :aria-invalid="Boolean(errors.name)"
          :aria-describedby="errors.name ? 'name-error' : undefined"
        />
        <small v-if="errors.name" id="name-error" class="field-error" role="alert">
          {{ errors.name }}
        </small>
      </label>

      <label class="form-field" for="contact-phone">
        <span>Phone number (+91) <span class="required-mark">*</span></span>
        <input
          id="contact-phone"
          v-model="form.phone_number"
          type="tel"
          name="phone_number"
          autocomplete="tel"
          placeholder="+91 98765 43210"
          required
          :aria-invalid="Boolean(errors.phone_number)"
          :aria-describedby="errors.phone_number ? 'phone-error phone-hint' : 'phone-hint'"
        />
        <small v-if="errors.phone_number" id="phone-error" class="field-error" role="alert">
          {{ errors.phone_number }}
        </small>
        <small id="phone-hint" class="field-hint">Enter an Indian number with the +91 country code.</small>
      </label>

      <label class="form-field" for="contact-email">
        <span>Email address</span>
        <input
          id="contact-email"
          v-model="form.email"
          type="email"
          name="email"
          autocomplete="email"
          maxlength="255"
          placeholder="alex@example.com"
          :aria-invalid="Boolean(errors.email)"
          :aria-describedby="errors.email ? 'email-error' : undefined"
        />
        <small v-if="errors.email" id="email-error" class="field-error" role="alert">
          {{ errors.email }}
        </small>
      </label>

      <label class="form-field form-field--wide" for="contact-address">
        <span>Address</span>
        <textarea
          id="contact-address"
          v-model="form.address"
          name="address"
          rows="3"
          autocomplete="street-address"
          placeholder="Street, city, or anything helpful"
        ></textarea>
      </label>
    </div>

    <div class="form-footer">
      <p><span class="required-mark">*</span> Required fields</p>
      <button class="button button--primary" type="submit" :disabled="loading">
        <span v-if="loading" class="button-spinner" aria-hidden="true"></span>
        {{ loading ? 'Saving…' : submitLabel }}
      </button>
    </div>
  </form>
</template>
