import { useNavigate } from 'react-router-dom'
import { Trophy, LogOut, User } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'

export default function Dashboard() {

  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-slate-100">

      <Navbar />

      <main className="max-w-5xl mx-auto p-6">

        <h1 className="text-3xl font-bold mb-2">
          Welcome, {user.fullName}
        </h1>

        <p className="text-gray-500 mb-6">
          {user.role} Dashboard
        </p>

        <div className="bg-white rounded-xl shadow p-6">

          <User
            size={45}
            className="text-green-600 mb-4"
          />

          <h2 className="text-xl font-semibold mb-4">
            Account Information
          </h2>

          <div className="space-y-3">

            <p>Name: {user.fullName}</p>

            <p>Email: {user.email}</p>

            <p>Role: {user.role}</p>

            <p>
              Account: {user.enabled ? 'Active' : 'Disabled'}
            </p>

            <p>
              Approval: {user.approved ? 'Approved' : 'Pending'}
            </p>

          </div>

        </div>

        {user.role === 'OWNER' && !user.approved && (

          <div className="mt-6 bg-amber-100 text-amber-800 p-4 rounded-xl">
            Your account is awaiting admin approval.
            You cannot manage venues until approved.
          </div>

        )}

      </main>

    </div>
  )
}