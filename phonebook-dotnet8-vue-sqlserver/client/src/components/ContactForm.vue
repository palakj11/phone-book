<script setup>
import { reactive, ref, watch } from 'vue'
import { phoneNumberExists } from '../api/contacts'

const props = defineProps({
  contact: { type: Object, default: null },
  submitting: { type: Boolean, default: false },
})

const emit = defineEmits(['save', 'cancel'])

const form = reactive({
  name: '',
  phoneNumber: '',
  email: '',
  address: '',
})

const errors = reactive({ name: '', phoneNumber: '', email: '', address: '' })
const checkingPhone = ref(false)

watch(
  () => props.contact,
  (contact) => {
    form.name = contact?.name ?? ''
    form.phoneNumber = contact?.phoneNumber ?? ''
    form.email = contact?.email ?? ''
    form.address = contact?.address ?? ''
    errors.name = ''
    errors.phoneNumber = ''
    errors.email = ''
    errors.address = ''
  },
  { immediate: true },
)

function validate() {
  errors.name = ''
  errors.phoneNumber = ''
  errors.email = ''
  errors.address = ''

  if (!form.name.trim()) errors.name = 'Name is required.'
  else if (form.name.trim().length > 255) errors.name = 'Name cannot exceed 255 characters.'

  const phone = form.phoneNumber.trim()
  if (!phone) errors.phoneNumber = 'Phone number is required.'
  else if (!/^\+?[0-9().\-\s]{7,50}$/.test(phone))
    errors.phoneNumber = 'Use 7-50 characters: digits, spaces, +, -, parentheses, dots.'

  const email = form.email.trim()
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    errors.email = 'Enter a valid email address.'

  if (form.address.trim().length > 2000) errors.address = 'Address cannot exceed 2000 characters.'

  return !errors.name && !errors.phoneNumber && !errors.email && !errors.address
}

async function checkDuplicatePhone() {
  const phone = form.phoneNumber.trim()
  if (!phone || !/^\+?[0-9().\-\s]{7,50}$/.test(phone)) return true

  checkingPhone.value = true
  try {
    const result = await phoneNumberExists(phone, props.contact?.id ?? null)
    if (result.exists) {
      errors.phoneNumber = 'A contact with this phone number already exists.'
      return false
    }
    return true
  } catch {
    // The optional check is a convenience; the API still enforces uniqueness.
    return true
  } finally {
    checkingPhone.value = false
  }
}

async function handleSubmit() {
  if (!validate()) return
  if (!(await checkDuplicatePhone())) return

  emit('save', {
    name: form.name.trim(),
    phoneNumber: form.phoneNumber.trim(),
    email: form.email.trim() || null,
    address: form.address.trim() || null,
  })
}
</script>

<template>
  <form class="card form" novalidate @submit.prevent="handleSubmit">
    <h2>{{ contact ? 'Edit contact' : 'Add contact' }}</h2>

    <div class="grid">
      <label>
        <span>Name *</span>
        <input v-model="form.name" :class="{ invalid: errors.name }" maxlength="255" />
        <small v-if="errors.name" class="field-error">{{ errors.name }}</small>
      </label>
      <label>
        <span>Phone number *</span>
        <input
          v-model="form.phoneNumber"
          :class="{ invalid: errors.phoneNumber }"
          maxlength="50"
          @blur="checkDuplicatePhone"
        />
        <small v-if="errors.phoneNumber" class="field-error">{{ errors.phoneNumber }}</small>
      </label>
      <label>
        <span>Email</span>
        <input v-model="form.email" type="email" :class="{ invalid: errors.email }" maxlength="255" />
        <small v-if="errors.email" class="field-error">{{ errors.email }}</small>
      </label>
      <label>
        <span>Address</span>
        <textarea v-model="form.address" :class="{ invalid: errors.address }" rows="2" maxlength="2000" />
        <small v-if="errors.address" class="field-error">{{ errors.address }}</small>
      </label>
    </div>

    <div class="form-actions">
      <button class="btn-secondary" type="button" :disabled="submitting" @click="emit('cancel')">
        Cancel
      </button>
      <button class="btn-primary" type="submit" :disabled="submitting || checkingPhone">
        {{ checkingPhone ? 'Checking...' : submitting ? 'Saving...' : contact ? 'Save changes' : 'Add contact' }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  margin-bottom: 1rem;
}

.form {
  padding: 1.25rem 1.5rem;
}

h2 {
  margin: 0 0 1rem;
  font-size: 1.15rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 0.85rem 1rem;
}

label {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
  font-size: 0.9rem;
  font-weight: 600;
  color: #374151;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 1.15rem;
}
</style>
