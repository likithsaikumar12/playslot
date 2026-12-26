import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Trophy, Eye, EyeOff } from 'lucide-react'
import toast from 'react-hot-toast'

import { useAuth } from '../context/AuthContext'
import { getDashboardPath } from '../utils/auth'

import { getErrorMessage } from '../utils/error'

export default function Login() {

    const navigate = useNavigate()
    const { login } = useAuth()

    const [form, setForm] = useState({
        email: '',
        password: ''
    })

    const [showPassword, setShowPassword] = useState(false)
    const [loading, setLoading] = useState(false)

    const handleChange = (e) => {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        })
    }

    const handleSubmit = async (e) => {
        e.preventDefault()
        setLoading(true)

        try {
            const user = await login(form)

            toast.success('Login successful')

            if (user.role === 'PLAYER') {
                navigate('/', { replace: true })
            } else {
                navigate(getDashboardPath(user.role), {
                    replace: true
                })
            }

        } catch (error) {
            console.error('Login error:', error.message)
            toast.error(getErrorMessage(error))
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center p-5">

            <div className="w-full max-w-md bg-white rounded-2xl p-8 shadow-xl">

                <div className="text-center mb-8">

                    <Trophy
                        size={45}
                        className="mx-auto text-green-600 mb-3"
                    />

                    <h1 className="text-3xl font-bold">
                        Play<span className="text-green-600">Slot</span>
                    </h1>

                    <p className="text-gray-500 mt-2">
                        Welcome back! Login to continue.
                    </p>

                </div>

                <form onSubmit={handleSubmit} className="space-y-5">

                    <div>
                        <label className="block font-medium mb-2">
                            Email address
                        </label>

                        <input
                            type="email"
                            name="email"
                            value={form.email}
                            onChange={handleChange}
                            placeholder="Enter your email"
                            required
                            className="w-full border border-gray-300 rounded-lg p-3 outline-none focus:border-green-500"
                        />
                    </div>

                    <div>

                        <label className="block font-medium mb-2">
                            Password
                        </label>

                        <div className="relative">

                            <input
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={form.password}
                                onChange={handleChange}
                                placeholder="Enter your password"
                                required
                                className="w-full border border-gray-300 rounded-lg p-3 pr-12 outline-none focus:border-green-500"
                            />

                            <button
                                type="button"
                                aria-label="Toggle password visibility"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute right-3 top-3 text-gray-500"
                            >
                                {showPassword ? <EyeOff /> : <Eye />}
                            </button>

                        </div>

                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg"
                    >
                        {loading ? 'Logging in...' : 'Login'}
                    </button>

                </form>

                <p className="text-center text-gray-600 mt-6">
                    Don't have an account?{' '}
                    <Link
                        to="/register"
                        className="text-green-600 font-semibold"
                    >
                        Register
                    </Link>
                </p>

            </div>

        </div>
    )
}