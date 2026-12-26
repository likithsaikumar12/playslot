import api from './axios'

export async function changePassword({ currentPassword, newPassword, confirmPassword }) {
  const response = await api.put('/account/password', {
    currentPassword, newPassword, confirmPassword
  })
  return response.data
}
