import { useEffect, useState } from 'react'

import {
  CalendarDays,
  CheckCircle,
  Clock,
  XCircle,
  IndianRupee,
  RefreshCw,
  Ticket
} from 'lucide-react'

import toast from 'react-hot-toast'

import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import Loader from '../../components/Loader'

import { useAuth } from '../../context/AuthContext'
import { getMyBookings } from '../../api/bookingApi'
import { getErrorMessage } from '../../utils/error'

export default function PlayerDashboard() {

  const { user } = useAuth()

  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const loadBookings = async () => {

    setLoading(true)
    setLoadError('')

    try {

      const data = await getMyBookings()
      setBookings(data)

    } catch (error) {

      const message = getErrorMessage(error)
      setLoadError(message)
      toast.error(message)

    } finally {

      setLoading(false)

    }
  }

  useEffect(() => {
    loadBookings()
  }, [])

  const confirmed = bookings.filter(
    booking => booking.status === 'CONFIRMED'
  ).length

  const pending = bookings.filter(
    booking => booking.status === 'PENDING_PAYMENT'
  ).length

  const cancelled = bookings.filter(
    booking => booking.status === 'CANCELLED'
  ).length

  // Dates are compared in the local calendar, not UTC.
  const now = new Date()
  const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')
  const todayTime = [String(now.getHours()).padStart(2, '0'), String(now.getMinutes()).padStart(2, '0')].join(':')
  const upcoming = bookings.filter(booking =>
    booking.status === 'CONFIRMED' && typeof booking.date === 'string' && (
      booking.date > today ||
      (booking.date === today && (booking.endTime?.slice(0, 5) || '23:59') > todayTime)
    )
  ).sort((a, b) => String(a.date).localeCompare(String(b.date)) ||
      String(a.startTime || '').localeCompare(String(b.startTime || '')))
  const nextBooking = upcoming[0]
  const pastConfirmed = bookings.filter(booking => booking.status === 'CONFIRMED' && typeof booking.date === 'string' &&
    (booking.date < today || (booking.date === today && booking.endTime &&
      booking.endTime.slice(0, 5) <= todayTime))).length
  const confirmedValue = bookings.filter(booking => booking.status === 'CONFIRMED')
    .reduce((sum, booking) => sum + (Number(booking.totalAmount) || 0), 0)
  const recentBookings = [...bookings].sort((a, b) => Number(b.id) - Number(a.id)).slice(0, 5)

  const stats = [
    {
      title: 'Total Bookings',
      value: bookings.length,
      Icon: CalendarDays,
      color: 'bg-blue-100 text-blue-700'
    },
    {
      title: 'Confirmed',
      value: confirmed,
      Icon: CheckCircle,
      color: 'bg-green-100 text-green-700'
    },
    {
      title: 'Pending Payment',
      value: pending,
      Icon: Clock,
      color: 'bg-amber-100 text-amber-700'
    },
    {
      title: 'Cancelled',
      value: cancelled,
      Icon: XCircle,
      color: 'bg-red-100 text-red-700'
    }
  ]

  const statusColors = {
    CONFIRMED: 'bg-green-100 text-green-700',
    PENDING_PAYMENT: 'bg-amber-100 text-amber-700',
    CANCELLED: 'bg-red-100 text-red-700',
    EXPIRED: 'bg-slate-100 text-gray-700'
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f8f6] text-slate-900">

      <Navbar />

      <main className="max-w-7xl mx-auto w-full flex-1 px-4 py-8 sm:px-6">

        {/* Welcome Section */}

        <section className="bg-gradient-to-br from-[#103b2b] to-[#17684b] text-white rounded-3xl p-6 md:p-9">

          <p className="text-green-400 font-medium">
            Player dashboard
          </p>

          <h1 className="text-3xl md:text-4xl font-bold mt-3">
            Welcome, {user?.fullName || "Player"}!
          </h1>

          <p className="text-slate-300 mt-3">
            Your reservations, upcoming games and booking activity at a glance.
          </p>

          <button type="button" onClick={loadBookings} disabled={loading}
            className="mt-5 inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-white/20 disabled:opacity-50">
            <RefreshCw size={16} /> Refresh dashboard
          </button>
        </section>

        {loading ? (

          <Loader />

        ) : loadError ? (

          <div className="bg-white border rounded-xl p-8 mt-8 text-center">

            <p className="text-red-600">
              {loadError}
            </p>

            <button
              onClick={loadBookings}
              className="bg-green-600 text-white px-5 py-2 rounded-lg mt-4"
            >
              Try Again
            </button>

          </div>

        ) : (

          <>
            {/* Statistics */}

            <section aria-label="Booking statistics" className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">

              {stats.map(({ title, value, Icon, color }) => (

                <div
                  key={title}
                  className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm sm:p-5"
                >

                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
                    <Icon size={24} />
                  </div>

                  <p className="text-slate-500 text-sm mt-4">
                    {title}
                  </p>

                  <h2 className="text-2xl sm:text-3xl font-bold mt-1 break-words">
                    {value}
                  </h2>

                </div>

              ))}

            </section>

            <section className="mt-6 grid gap-4 lg:grid-cols-3">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold">Next or current game</h2>
                  <CalendarDays size={22} className="text-green-700" />
                </div>
                {nextBooking ? (
                  <div className="mt-4 rounded-xl bg-[#edf5ef] p-4">
                    <p className="text-xl font-bold text-green-950">{nextBooking.venueName || "Venue"}</p>
                    <p className="mt-2 text-sm text-slate-700">{nextBooking.date} · {nextBooking.startTime?.slice(0, 5)} – {nextBooking.endTime?.slice(0, 5)}</p>
                    <p className="mt-3 text-sm font-semibold text-green-800">{upcoming.length} upcoming / ongoing confirmed booking(s)</p>
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl bg-[#f5f8f6] p-4 text-sm text-slate-600">No upcoming confirmed games.</p>
                )}
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold">Booking value</h2>
                  <IndianRupee size={22} className="text-green-700" />
                </div>
                <p className="mt-4 text-3xl font-bold text-green-950 break-words">₹{confirmedValue.toLocaleString('en-IN')}</p>
                <p className="mt-1 text-sm text-slate-500">Total confirmed booking value</p>
                <p className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-600">{pastConfirmed} past confirmed booking(s)</p>
              </div>
            </section>

            {/* Recent Bookings */}
            <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 mt-6 shadow-sm">

              <div className="flex items-center justify-between gap-4 mb-6">

                <div>

                  <h2 className="text-2xl font-bold">
                    Recent Bookings
                  </h2>

                  <p className="text-slate-500 mt-1">
                    Track your latest reservations.
                  </p>

                </div>

                <Ticket className="text-green-600" size={30} />

              </div>

              {bookings.length === 0 ? (

                <div className="text-center py-12">

                  <CalendarDays
                    size={50}
                    className="mx-auto text-gray-300"
                  />

                  <h3 className="text-xl font-semibold mt-4">
                    No bookings yet
                  </h3>

                  <p className="text-slate-500 mt-2">
                    Your reservations will appear here once you make a booking.
                  </p>

                </div>

              ) : (

                <div className="overflow-x-auto">

                  <table className="w-full text-left whitespace-nowrap">

                    <thead className="bg-slate-100 text-slate-600 text-sm">

                      <tr>
                        <th className="p-4">Booking ID</th>
                        <th className="p-4">Venue</th>
                        <th className="p-4">Date</th>
                        <th className="p-4">Time</th>
                        <th className="p-4">Amount</th>
                        <th className="p-4">Status</th>
                      </tr>

                    </thead>

                    <tbody>

                      {recentBookings.map(booking => (

                        <tr
                          key={booking.id}
                          className="border-b border-gray-100"
                        >

                          <td className="p-4">
                            #{booking.id}
                          </td>

                          <td className="p-4 font-medium">
                            {booking.venueName}
                          </td>

                          <td className="p-4">
                            {booking.date}
                          </td>

                          <td className="p-4">

                            {booking.startTime?.slice(0, 5)}
                            {' - '}
                            {booking.endTime?.slice(0, 5)}

                          </td>

                          <td className="p-4 font-semibold">
                            ₹{booking.totalAmount}
                          </td>

                          <td className="p-4">

                            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${statusColors[booking.status] || 'bg-slate-100'}`}>

                              {booking.status?.replaceAll('_', ' ')}

                            </span>

                          </td>

                        </tr>

                      ))}

                    </tbody>

                  </table>

                </div>

              )}

            </section>

          </>

        )}

      </main>

      <Footer />

    </div>
  )
}