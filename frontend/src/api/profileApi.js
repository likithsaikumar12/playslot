// Use the same authenticated Axios instance as authApi.js.
import api from './axios'

export async function getProfile({ signal } = {}) {
  const response = await api.get('/account/profile', { signal })
  return response.data
}

export async function updateProfile({ fullName, phone }) {
  const response = await api.put('/account/profile', { fullName, phone })
  return response.data
}
