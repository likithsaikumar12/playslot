import axios from 'axios'

// Local Vite proxy by default; set VITE_API_BASE_URL for separate hosting.
const baseURL = (import.meta.env.VITE_API_BASE_URL || '/api')
  .trim()
  .replace(/\/+$/, '') || '/api'

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json'
  }
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')

  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  return config
})

export default api
