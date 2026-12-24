<script setup>
defineProps({
  contacts: { type: Array, required: true },
  loading: { type: Boolean, default: false },
  busyId: { type: Number, default: null },
})

defineEmits(['edit', 'delete'])

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString()
}
</script>

<template>
  <div class="card">
    <p v-if="loading" class="state">Loading contacts...</p>
    <p v-else-if="!contacts.length" class="state">No contacts found.</p>

    <div v-else class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Address</th>
            <th>Created</th>
            <th class="actions">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="contact in contacts" :key="contact.id">
            <td class="strong">{{ contact.name }}</td>
            <td>{{ contact.phoneNumber }}</td>
            <td>{{ contact.email || '—' }}</td>
            <td>{{ contact.address || '—' }}</td>
            <td>{{ formatDate(contact.createdAt) }}</td>
            <td class="actions">
              <div class="row-actions">
                <button
                  class="btn-secondary"
                  type="button"
                  :disabled="busyId === contact.id"
                  @click="$emit('edit', contact)"
                >
                  Edit
                </button>
                <button
                  class="btn-danger"
                  type="button"
                  :disabled="busyId === contact.id"
                  @click="$emit('delete', contact)"
                >
                  {{ busyId === contact.id ? 'Deleting...' : 'Delete' }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 0.75rem;
  overflow: hidden;
}

.table-wrap {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  text-align: left;
  font-size: 0.95rem;
}

th,
td {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid #f3f4f6;
  vertical-align: top;
}

th {
  background: #f9fafb;
  color: #4b5563;
  font-size: 0.8rem;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

tr:last-child td {
  border-bottom: none;
}

.strong {
  font-weight: 600;
}

.actions {
  white-space: nowrap;
  text-align: right;
}

.row-actions {
  display: inline-flex;
  gap: 0.4rem;
}

.row-actions button {
  padding: 0.35rem 0.7rem;
  font-size: 0.85rem;
}

.state {
  margin: 0;
  padding: 2rem 1rem;
  text-align: center;
  color: #6b7280;
}
</style>
