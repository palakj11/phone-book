import { reactive } from 'vue'

export const notifications = reactive([])
let notificationId = 0

export function notify(message, type = 'success') {
  const notification = {
    id: ++notificationId,
    message,
    type,
  }
  notifications.push(notification)

  window.setTimeout(() => dismissNotification(notification.id), 4500)
}

export function dismissNotification(id) {
  const index = notifications.findIndex((notification) => notification.id === id)
  if (index !== -1) notifications.splice(index, 1)
}
