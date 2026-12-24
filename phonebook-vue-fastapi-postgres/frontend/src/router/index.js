import { createRouter, createWebHistory } from 'vue-router'
import AddContactView from '../views/AddContactView.vue'
import ContactDetailView from '../views/ContactDetailView.vue'
import ContactListView from '../views/ContactListView.vue'
import EditContactView from '../views/EditContactView.vue'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import RegisterView from '../views/RegisterView.vue'
import { isAuthenticated } from '../services/auth'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'dashboard', component: HomeView, meta: { requiresAuth: true } },
    { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
    { path: '/register', name: 'register', component: RegisterView, meta: { guestOnly: true } },
    { path: '/contacts', name: 'contacts', component: ContactListView, meta: { requiresAuth: true } },
    { path: '/contacts/add', name: 'contact-add', component: AddContactView, meta: { requiresAuth: true } },
    {
      path: '/contacts/:id',
      name: 'contact-detail',
      component: ContactDetailView,
      props: true,
      meta: { requiresAuth: true },
    },
    {
      path: '/contacts/:id/edit',
      name: 'contact-edit',
      component: EditContactView,
      props: true,
      meta: { requiresAuth: true },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.beforeEach((to) => {
  const authed = isAuthenticated()
  if (to.meta.requiresAuth && !authed) return { name: 'login' }
  if (to.meta.guestOnly && authed) return { name: 'dashboard' }
  return true
})

export default router
