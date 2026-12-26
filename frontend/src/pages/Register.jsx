import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Trophy, User, Store } from 'lucide-react'
import toast from 'react-hot-toast'

import { useAuth } from '../context/AuthContext'

import { getErrorMessage } from '../utils/error'

export default function Register() {

    const navigate = useNavigate()
    const { register } = useAuth()

    const [loading, setLoading] = useState(false)

    const [form, setForm] = useState({
        fullName: '',
        email: '',
        phone: '',
        password: '',
        role: 'PLAYER'
    })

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

            await register(form)

            toast.success(
                form.role === 'OWNER'
                    ? 'Registered! Awaiting admin approval.'
                    : 'Registration successful'
            )

            navigate('/login')

        } catch (error) {

            toast.error(getErrorMessage(error))

        }

     finally {
        setLoading(false)
    }
}

const inputClass =
    'w-full border border-gray-300 rounded-lg p-3 outline-none focus:border-green-500'

return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-5">

        <div className="w-full max-w-lg bg-white rounded-2xl p-8 shadow-xl">

            <div className="text-center mb-6">

                <Trophy
                    size={40}
                    className="mx-auto text-green-600 mb-3"
                />

                <h1 className="text-3xl font-bold">
                    Join Play<span className="text-green-600">Slot</span>
                </h1>

                <p className="text-gray-500 mt-2">
                    Create your account
                </p>

            </div>

            <form onSubmit={handleSubmit} className="space-y-4">

                <label className="block font-medium">
                    Register as
                </label>

                <div className="grid grid-cols-2 gap-3">

                    {[
                        { role: 'PLAYER', label: 'Player', Icon: User },
                        { role: 'OWNER', label: 'Business Owner', Icon: Store }
                    ].map(({ role, label, Icon }) => (

                        <button
                            key={role}
                            type="button"
                            onClick={() => setForm({ ...form, role })}
                            className={`border-2 rounded-xl p-4 ${form.role === role
                                ? 'border-green-600 bg-green-50 text-green-700'
                                : 'border-gray-200'
                                }`}
                        >
                            <Icon className="mx-auto mb-2" />
                            {label}
                        </button>

                    ))}

                </div>

                <input
                    className={inputClass}
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Full name"
                    required
                />

                <input
                    className={inputClass}
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={handleChange}
                    placeholder="Email address"
                    required
                />

                <input
                    className={inputClass}
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="Mobile number"
                    pattern="[6-9][0-9]{9}"
                    maxLength={10}
                    title="Enter a 10-digit mobile number starting with 6, 7, 8 or 9"
                    required
                />

                <input
                    className={inputClass}
                    type="password"
                    name="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Password"
                    minLength={8}
                    required
                />

                {form.role === 'OWNER' && (
                    <div className="bg-amber-50 text-amber-800 text-sm p-3 rounded-lg">
                        Business owners require admin approval
                        before managing venues.
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-semibold py-3 rounded-lg"
                >
                    {loading ? 'Creating account...' : 'Create Account'}
                </button>

            </form>

            <p className="text-center text-gray-600 mt-6">
                Already registered?{' '}
                <Link
                    to="/login"
                    className="text-green-600 font-semibold"
                >
                    Login
                </Link>
            </p>

        </div>

    </div>
)
}