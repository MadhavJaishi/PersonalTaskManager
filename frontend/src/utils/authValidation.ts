import axios from 'axios'

export const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,30}$/
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const validateUsername = (username: string): string | null => {
  const trimmed = username.trim()
  if (!trimmed) {
    return 'Please enter a username.'
  }
  if (!USERNAME_REGEX.test(trimmed)) {
    return 'Username must be 3-30 characters and contain only letters, numbers, underscores, dots, or hyphens.'
  }
  return null
}

export const validateEmail = (email: string): string | null => {
  const trimmed = email.trim()
  if (!trimmed) {
    return 'Please enter an email address.'
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address.'
  }
  return null
}

export const validateOtp = (otp: string): string | null => {
  const trimmed = otp.trim()
  if (!trimmed) {
    return 'Please enter the verification code sent to your email.'
  }
  if (!/^\d{6}$/.test(trimmed)) {
    return 'Verification code must be 6 digits.'
  }
  return null
}

export const getAuthErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | undefined
    return data?.error || err.message || fallback
  }
  if (err instanceof Error) return err.message
  return fallback
}
