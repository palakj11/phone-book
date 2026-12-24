<script setup>
defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: 'Search by name or phone number',
  },
})

const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <label class="search-field">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4.2 4.2" />
    </svg>
    <input
      :value="modelValue"
      type="search"
      :placeholder="placeholder"
      aria-label="Search contacts by name or phone number"
      @input="emit('update:modelValue', $event.target.value)"
    />
    <button
      v-if="modelValue"
      class="search-clear"
      type="button"
      aria-label="Clear search"
      @click="emit('update:modelValue', '')"
    >
      ×
    </button>
  </label>
</template>
