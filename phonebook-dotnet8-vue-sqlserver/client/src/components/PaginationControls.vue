<script setup>
import { computed } from 'vue'

const props = defineProps({
  currentPage: { type: Number, required: true },
  totalPages: { type: Number, required: true },
  totalCount: { type: Number, required: true },
  pageSize: { type: Number, required: true },
})

const emit = defineEmits(['change'])

const from = computed(() =>
  props.totalCount === 0 ? 0 : (props.currentPage - 1) * props.pageSize + 1,
)
const to = computed(() => Math.min(props.currentPage * props.pageSize, props.totalCount))

const pages = computed(() => {
  const windowSize = 5
  const start = Math.max(1, props.currentPage - Math.floor(windowSize / 2))
  const end = Math.min(props.totalPages, start + windowSize - 1)
  const result = []
  for (let page = start; page <= end; page += 1) result.push(page)
  return result
})
</script>

<template>
  <div class="pagination">
    <span class="summary">
      Showing {{ from }}–{{ to }} of {{ totalCount }} contact{{ totalCount === 1 ? '' : 's' }}
    </span>
    <div class="controls">
      <button
        class="btn-secondary"
        type="button"
        :disabled="currentPage <= 1"
        @click="emit('change', currentPage - 1)"
      >
        Previous
      </button>
      <button
        v-for="page in pages"
        :key="page"
        type="button"
        :class="page === currentPage ? 'btn-primary' : 'btn-secondary'"
        :aria-current="page === currentPage ? 'page' : undefined"
        @click="emit('change', page)"
      >
        {{ page }}
      </button>
      <button
        class="btn-secondary"
        type="button"
        :disabled="currentPage >= totalPages"
        @click="emit('change', currentPage + 1)"
      >
        Next
      </button>
    </div>
  </div>
</template>

<style scoped>
.pagination {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 1rem;
}

.summary {
  color: #4b5563;
  font-size: 0.9rem;
}

.controls {
  display: flex;
  gap: 0.35rem;
}

.controls button {
  min-width: 2.4rem;
  padding: 0.45rem 0.7rem;
}
</style>
