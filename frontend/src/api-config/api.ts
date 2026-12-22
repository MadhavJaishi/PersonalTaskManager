import axios from 'axios'

const backendUrl =
  import.meta.env.VITE_PRIMARY_BACKEND_URL ||
  import.meta.env.VITE_BACKEND_URL

export const api = axios.create({
  baseURL: backendUrl,
  withCredentials: true,
})
