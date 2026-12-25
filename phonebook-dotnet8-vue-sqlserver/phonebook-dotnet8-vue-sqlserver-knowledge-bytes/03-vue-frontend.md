# 03 — Vue Frontend Knowledge Bytes

## Byte 25: Vue application entry point
**Builds on:** Byte 1

**In plain terms:** The Vue client starts from `main.js`. It creates the Vue application using the root component and mounts it into the HTML page.

**The code:**
```javascript
import { createApp } from 'vue'
import App from './App.vue'
import './style.css'

createApp(App).mount('#app')
```
**What's happening:** `App.vue` becomes the root of the component tree. The CSS is loaded globally, and Vue takes control of the element with ID `app`.

**Why it matters:** This is the frontend boot sequence. If the mount element or entry point is wrong, the Vue interface will not appear.

## Byte 26: App.vue coordinates the screen
**Builds on:** Byte 25

**In plain terms:** `App.vue` is the main screen coordinator. It keeps the current contact list, search term, page information, and form state, then passes the relevant data and actions to smaller components.

**The code:**
```vue
<ContactList
  :contacts="contacts"
  @edit="openEditForm"
  @delete="deleteContact"
/>
<PaginationControls
  :current-page="currentPage"
  :total-pages="totalPages"
  @page-change="changePage"
/>
```
**What's happening:** Props send data down to child components. Events send user actions back up to the parent.

**Why it matters:** Splitting the screen into components makes each part easier to understand and maintain.

## Byte 27: API helper module
**Builds on:** Byte 26

**In plain terms:** `client/src/api/contacts.js` centralizes HTTP requests. Components call helper functions rather than repeating endpoint URLs and `fetch` configuration everywhere.

**The code:**
```javascript
const API_BASE = '/api/contacts'

export async function getContacts(params) {
  const query = new URLSearchParams(params)
  const response = await fetch(`${API_BASE}?${query}`)
  // response handling follows
}
```
**What's happening:** `URLSearchParams` converts paging/search values into a query string. The helper sends the request to the backend route.

**Why it matters:** One API module gives the frontend a single place to manage request construction and error handling.

## Byte 28: Native fetch and JSON
**Builds on:** Byte 27

**In plain terms:** `fetch` is the browser's built-in HTTP API. The frontend sends requests to the .NET backend and reads JSON responses.

**The code:**
```javascript
const response = await fetch(url, options)
const data = await response.json()
if (!response.ok) {
  throw new Error(data.message || 'Request failed')
}
```
**What's happening:** The response body is parsed as JSON. `response.ok` is true for successful HTTP status codes and false for error statuses.

**Why it matters:** HTTP errors must be handled explicitly; `fetch` does not automatically reject its promise for a 400 or 404 response.

## Byte 29: ContactList component
**Builds on:** Bytes 26–28

**In plain terms:** `ContactList.vue` focuses on displaying contacts and exposing actions such as edit or delete. It does not own the database logic.

**The code:**
```vue
<button @click="$emit('edit', contact)">Edit</button>
<button @click="$emit('delete', contact.id)">Delete</button>
```
**What's happening:** A click emits an event to the parent component. The parent decides which API operation to run and when to refresh the list.

**Why it matters:** The list component remains reusable and focused on presentation rather than becoming responsible for every application workflow.

## Byte 30: ContactForm component
**Builds on:** Bytes 26–28

**In plain terms:** `ContactForm.vue` collects contact details and handles form-level interaction. It can be used for both creating a new contact and editing an existing one, depending on the data supplied by its parent.

**The code:**
```vue
<form @submit.prevent="submitForm">
  <!-- contact inputs -->
  <button type="submit">Save</button>
</form>
```
**What's happening:** `@submit.prevent` stops the browser's default full-page form submission and calls the Vue method. The component validates/collects values and emits or submits the resulting contact data according to its implementation.

**Why it matters:** The user gets an interactive single-page experience, and the form behavior stays separate from the contact table.

## Byte 31: Phone number uniqueness check
**Builds on:** Bytes 24, 27, and 30

**In plain terms:** Before saving, the form can ask the API whether a phone number already exists. When editing, it can pass the current contact ID so that the contact does not conflict with itself.

**The code:**
```text
GET /api/contacts/exists?phoneNumber=...&excludeId=...
```
**What's happening:** The backend returns `{ exists: true/false }`. The optional `excludeId` means “ignore this record while checking.”

**Why it matters:** It gives users earlier feedback, but the database duplicate constraint is still essential because another request could insert the same number at the same time.

## Byte 32: SearchBox component
**Builds on:** Bytes 26–28

**In plain terms:** `SearchBox.vue` provides the search input. It reports changed search text to the parent, which can reset the page and request a filtered result set.

**The code:**
```vue
<input
  :value="modelValue"
  @input="$emit('update:modelValue', $event.target.value)"
/>
```
**What's happening:** This is Vue's component `v-model` convention: the parent supplies a value and listens for `update:modelValue` to receive edits.

**Why it matters:** The search input does not need to know how SQL filtering works. It only communicates the text the user entered.

## Byte 33: PaginationControls component
**Builds on:** Bytes 19–20 and 26

**In plain terms:** Pagination controls let the user move between pages. The parent supplies the current page and total pages; the component emits the page the user selected.

**The code:**
```vue
<button
  :disabled="currentPage <= 1"
  @click="$emit('page-change', currentPage - 1)">
  Previous
</button>
```
**What's happening:** The Previous button is disabled on the first page. A similar Next control is disabled at the last page.

**Why it matters:** The component reflects the server's pagination metadata instead of trying to load and paginate the entire contact collection in the browser.

## Byte 34: Vite development proxy and production build
**Builds on:** Bytes 5 and 25–28

**In plain terms:** Vite runs the frontend development server and builds the production files. The project's Vite configuration directs API requests to the .NET server during development and writes the production build into the API's `wwwroot`.

**The code:**
```javascript
// Vite config uses a development proxy for /api
// and outputs the production build to ../PhonebookApp.Api/wwwroot
```
**What's happening:** In development, the browser loads the Vue app from Vite and API calls are proxied to Kestrel. In production, Kestrel serves the compiled frontend and API from the same origin.

**Why it matters:** Developers get hot reload without needing a separate production web server, while deployment can use one ASP.NET Core host.
