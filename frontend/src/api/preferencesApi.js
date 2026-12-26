import api from './axios'

export async function getPreferences({ signal } = {}) {
  const response = await api.get('/account/preferences', { signal })
  return response.data
}

export async function savePreferences({ activityEmails, productUpdates }) {
  const response = await api.put('/account/preferences', { activityEmails, productUpdates })
  return response.data
}
