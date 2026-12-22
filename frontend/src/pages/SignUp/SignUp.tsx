import React, { useState } from 'react'
import axios from 'axios'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { setUser } from '../../redux/userSlice'
import type { AppDispatch } from '../../redux/store'
import { useAuth } from '../../auth'
import { api } from '../../api-config/api'
import AuthLayout from '../../components/AuthLayout'

const getErrorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | undefined
    return data?.error || err.message || fallback
  }
  if (err instanceof Error) return err.message
  return fallback
}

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
  }

  const requestOtp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!formData.username.trim()) {
      setError('Please enter your username.')
      return
    }
    if (!formData.email.trim()) {
      setError('Please enter a valid email address.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const response = await api.post('/auth/send-otp', {
        email: formData.email.trim(),
      })
      if (response.data?.ok || response.status === 200) {
        setStep('verify')
      }
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Sign up failed'))
    } finally {
      setLoading(false)
    }
  }

  const verifyOtp = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!formData.otptoken.trim()) {
      setError('Please enter the verification code sent to your email.')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const verifyRes = await api.post('/auth/verify-otp', {
        email: formData.email.trim(),
        otptoken: formData.otptoken.trim(),
        username: formData.username.trim(),
      })

      const userObj = verifyRes.data?.user || {
        email: formData.email.trim(),
        username: formData.username.trim(),
      }

      localStorage.setItem('user', JSON.stringify(userObj))
      dispatch(setUser(userObj))
      login()
      navigate('/dashboard')
    } catch (err: unknown) {
      setError(getErrorMessage(err, 'Invalid verification code'))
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
          <Link to="/login" className="text-blue-400 hover:text-blue-300 font-semibold">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
            Username
          </label>

          <input
            type="text"
            required
            value={formData.username}
            onChange={(e) => handleChange('username', e.target.value)}
            disabled={step === 'verify'}
            placeholder="e.g. Madhav"
            className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
            Email Address
          </label>

          <input
            type="email"
            required
            value={formData.email}
            onChange={(e) => handleChange('email', e.target.value)}
            disabled={step === 'verify'}
            placeholder="name@example.com"
            className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
          />
        </div>

        {step === 'verify' && (
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wider">
              Verification Code
            </label>

            <input
              type="text"
              required
              maxLength={6}
              value={formData.otptoken}
              onChange={(e) => handleChange('otptoken', e.target.value)}
              placeholder="123456"
              className="w-full bg-slate-800/80 border border-slate-700 rounded-xl px-4 py-3 text-center tracking-[0.5em] text-xl font-mono text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 rounded-xl p-3 text-xs font-medium">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 rounded-xl transition-all shadow-md disabled:opacity-50 cursor-pointer"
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
            onClick={() => setStep('request')}
            className="w-full text-slate-400 hover:text-white text-xs text-center py-1 transition cursor-pointer"
          >
            Change Details / Resend Code
          </button>
        )}
      </form>
    </AuthLayout>
  )
}

export default SignUp
