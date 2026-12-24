import { createRouter, createMemoryHistory } from 'vue-router'

const Placeholder = { template: '<div />' }

export function createTestRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'dashboard', component: Placeholder },
      { path: '/contacts', name: 'contacts', component: Placeholder },
      { path: '/contacts/add', name: 'contact-add', component: Placeholder },
      {
        path: '/contacts/:id',
        name: 'contact-detail',
        component: Placeholder,
        props: true,
      },
      {
        path: '/contacts/:id/edit',
        name: 'contact-edit',
        component: Placeholder,
        props: true,
      },
    ],
  })
}
