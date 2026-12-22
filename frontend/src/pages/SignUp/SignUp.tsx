import React, { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { toast } from 'react-toastify'
import { setUser } from '../../redux/userSlice'
import type { AppDispatch } from '../../redux/store'
import { useAuth } from '../../auth'
import { api } from '../../api-config/api'
import AuthLayout from '../../components/AuthLayout'
import {
  getAuthErrorMessage,
  validateEmail,
  validateOtp,
  validateUsername,
} from '../../utils/authValidation'

const SignUp = () => {
  const { isLoggedIn, login } = useAuth()
  const [step, setStep] = useState<'request' | 'verify'>('request')
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    otptoken: '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const dispatch = useDispatch<AppDispatch>()

  const handleChange = (name: 'username' | 'email' | 'otptoken', value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (error) setError(null)
  }

  const requestOtp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const trimmedUsername = formData.username.trim()
    const normalizedEmail = formData.email.trim().toLowerCase()

    const usernameError = validateUsername(trimmedUsername)
    if (usernameError) {
      setError(usernameError)
      toast.error(usernameError)
      return
    }

    const emailError = validateEmail(normalizedEmail)
    if (emailError) {
      setError(emailError)
      toast.error(emailError)
      return
    }

    setLoading(true)
    setError(null)
    try {
      const response = await api.post<{ ok?: boolean; message?: string }>('/auth/send-otp', {
        flow: 'signup',
        username: trimmedUsername,
        email: normalizedEmail,
      })

      if (response.data?.ok === true) {
        setStep('verify')
        toast.success(response.data.message || 'Verification code sent to your email.')
      } else {
        const msg = 'Unable to send verification code. Please try again.'
        setError(msg)
        toast.error(msg)
      }
    } catch (err: unknown) {
      const msg = getAuthErrorMessage(err, 'Unable to send verification code.')
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const trimmedOtp = formData.otptoken.trim()
    const otpError = validateOtp(trimmedOtp)
    if (otpError) {
      setError(otpError)
      toast.error(otpError)
      return
    }

    const normalizedEmail = formData.email.trim().toLowerCase()
    const trimmedUsername = formData.username.trim()

    setLoading(true)
    setError(null)
    try {
      const verifyRes = await api.post<{
        ok?: boolean
        user?: { id: string; email: string; username: string }
        error?: string
      }>('/auth/verify-otp', {
        email: normalizedEmail,
        otptoken: trimmedOtp,
        username: trimmedUsername,
      })

      if (!verifyRes.data?.ok || !verifyRes.data?.user) {
        const msg = verifyRes.data?.error || 'Authentication failed. Please try again.'
        setError(msg)
        toast.error(msg)
        return
      }

      const userObj = verifyRes.data.user
      localStorage.setItem('user', JSON.stringify(userObj))
      dispatch(setUser(userObj))
      login()
      toast.success('Account created and verified! Welcome to ClearTrack.')
      navigate('/dashboard')
    } catch (err: unknown) {
      const msg = getAuthErrorMessage(err, 'Invalid verification code.')
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    if (step === 'request') {
      void requestOtp(e)
    } else {
      void verifyOtp(e)
    }
  }

  if (isLoggedIn) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <AuthLayout
      subtitle="Create your account using email verification code"
      step={step}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 hover:text-blue-700 font-semibold">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wider">
            Username
          </label>

          <input
            type="text"
            value={formData.username}
            onChange={(e) => handleChange('username', e.target.value)}
            disabled={step === 'verify'}
            placeholder="e.g. Madhav"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-sm disabled:opacity-60"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wider">
            Email Address
          </label>

          <input
            type="email"
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            disabled={step === 'verify'}
            placeholder="name@example.com"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 text-sm disabled:opacity-60"
          />
        </div>

        {step === 'verify' && (
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wider">
              Verification Code
            </label>

            <input
              type="text"
              maxLength={6}
              value={formData.otptoken}
              onChange={(e) => handleChange('otptoken', e.target.value)}
              placeholder="123456"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-center tracking-[0.5em] text-xl font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-600 rounded-xl p-3 text-xs font-medium">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-all shadow-sm disabled:opacity-50 cursor-pointer"
        >
          {loading
            ? 'Processing...'
            : step === 'request'
            ? 'Send Verification Code'
            : 'Verify & Continue'}
        </button>

        {step === 'verify' && (
          <button
            type="button"
            onClick={() => {
              setStep('request')
              setError(null)
            }}
            className="w-full text-slate-500 hover:text-slate-800 text-xs text-center py-1 transition cursor-pointer"
          >
            Change Details / Resend Code
          </button>
        )}
      </form>
    </AuthLayout>
  )
}

export default SignUp
