<script setup>
defineProps({
  modelValue: { type: String, default: '' },
  busy: { type: Boolean, default: false },
})

defineEmits(['update:modelValue', 'search', 'clear'])
</script>

<template>
  <form class="search-box" role="search" @submit.prevent="$emit('search')">
    <input
      type="search"
      :value="modelValue"
      placeholder="Search by name, phone, or email..."
      aria-label="Search contacts"
      @input="$emit('update:modelValue', $event.target.value)"
    />
    <button class="btn-primary" type="submit" :disabled="busy">Search</button>
    <button
      v-if="modelValue"
      class="btn-secondary"
      type="button"
      :disabled="busy"
      @click="$emit('clear')"
    >
      Clear
    </button>
  </form>
</template>

<style scoped>
.search-box {
  display: flex;
  gap: 0.5rem;
  flex: 1;
  min-width: 260px;
}
</style>
