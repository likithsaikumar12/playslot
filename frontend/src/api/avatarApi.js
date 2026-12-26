import api from './axios'

export async function getAvatar({ signal } = {}) {
  const response = await api.get('/account/avatar', { responseType: 'blob', signal })
  return response.status === 204 || !response.data?.size ? null : response.data
}
export async function uploadAvatar(file) {
  const form = new FormData()
  form.append('file', file)
  const response = await api.post('/account/avatar', form, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return response.data
}
export async function removeAvatar() {
  const response = await api.delete('/account/avatar')
  return response.data
}
