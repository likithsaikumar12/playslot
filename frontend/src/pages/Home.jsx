import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import {
  Search,
  MapPin,
  CalendarCheck,
  ShieldCheck,
  Zap,
  ArrowRight
} from 'lucide-react'

import toast from 'react-hot-toast'

import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import VenueCard from '../components/VenueCard'
import Loader from '../components/Loader'

import { getAllVenues } from '../api/venueApi'
import { getErrorMessage } from '../utils/error'

const sports = [
  { name: 'Cricket', value: 'CRICKET', icon: '🏏' },
  { name: 'Football', value: 'FOOTBALL', icon: '⚽' },
  { name: 'Badminton', value: 'BADMINTON', icon: '🏸' },
  { name: 'Tennis', value: 'TENNIS', icon: '🎾' },
  { name: 'Basketball', value: 'BASKETBALL', icon: '🏀' },
  { name: 'Volleyball', value: 'VOLLEYBALL', icon: '🏐' }
]

export default function Home() {

  const navigate = useNavigate()

  const [venues, setVenues] = useState([])
  const [loading, setLoading] = useState(true)
  const [city, setCity] = useState('')
  const [sport, setSport] = useState('')

  useEffect(() => {

    const loadVenues = async () => {

      try {
        const data = await getAllVenues()
        setVenues(data)
      } catch (error) {
        toast.error(getErrorMessage(error))
      } finally {
        setLoading(false)
      }

    }

    loadVenues()

  }, [])

  const handleSearch = (e) => {

    e.preventDefault()

    const params = new URLSearchParams()

    if (city.trim()) params.set('city', city.trim())
    if (sport) params.set('sport', sport)

    navigate(`/venues?${params.toString()}`)
  }

  return (
    <>

      <Navbar />

      {/* Hero Section */}

      <section className="bg-gradient-to-br from-slate-950 via-slate-900 to-green-950 text-white py-24 px-5">

        <div className="max-w-5xl mx-auto text-center">

          <span className="text-green-400 uppercase tracking-widest font-semibold text-sm">
            Your game. Your time. Your place.
          </span>

          <h1 className="text-5xl md:text-7xl font-extrabold mt-5 leading-tight">

            Find. Book.
            <span className="text-green-400"> Play.</span>

          </h1>

          <p className="text-slate-300 text-lg mt-6 max-w-2xl mx-auto">

            Discover sports venues, find available time
            slots and book your next game in seconds.

          </p>

          <form
            onSubmit={handleSearch}
            className="mt-10 bg-white p-3 rounded-2xl grid grid-cols-1 md:grid-cols-3 gap-3 max-w-3xl mx-auto text-slate-900"
          >

            <div className="flex items-center gap-2 px-3">

              <MapPin className="text-green-600" />

              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Enter your city"
                className="w-full py-3 outline-none"
              />

            </div>

            <select
              value={sport}
              onChange={(e) => setSport(e.target.value)}
              className="bg-gray-100 rounded-lg px-3 py-3 outline-none"
            >

              <option value="">All Sports</option>

              {sports.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.name}
                </option>
              ))}

            </select>

            <button className="bg-green-600 hover:bg-green-700 text-white rounded-lg py-3 flex items-center justify-center gap-2 font-semibold">

              <Search size={20} />
              Find Venues

            </button>

          </form>

        </div>

      </section>

      {/* Sports Categories */}

      <section className="max-w-7xl mx-auto px-5 py-16">

        <h2 className="text-3xl font-bold">
          Explore by Sport
        </h2>

        <p className="text-gray-500 mt-2">
          Choose your favourite game.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mt-8">

          {sports.map((item) => (

            <Link
              key={item.value}
              to={`/venues?sport=${item.value}`}
              className="bg-white border border-gray-200 rounded-2xl p-6 text-center hover:border-green-500 hover:bg-green-50 transition"
            >

              <div className="text-5xl mb-3">
                {item.icon}
              </div>

              <h3 className="font-semibold">
                {item.name}
              </h3>

            </Link>

          ))}

        </div>

      </section>

      {/* Featured Venues */}

      <section className="max-w-7xl mx-auto px-5 pb-16">

        <div className="flex items-center justify-between gap-4 mb-8">

          <div>

            <h2 className="text-3xl font-bold">
              Explore Venues
            </h2>

            <p className="text-gray-500 mt-2">
              Find the perfect place for your next game.
            </p>

          </div>

          <Link
            to="/venues"
            className="flex items-center gap-2 text-green-700 font-semibold"
          >
            View All
            <ArrowRight size={18} />
          </Link>

        </div>

        {loading ? (

          <Loader />

        ) : venues.length === 0 ? (

          <p className="text-gray-500 text-center py-10">
            No venues available at the moment.
          </p>

        ) : (

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

            {venues.slice(0, 6).map((venue) => (

              <VenueCard key={venue.id} venue={venue} />

            ))}

          </div>

        )}

      </section>

      {/* Why PlaySlot */}

      <section className="bg-slate-100 py-16 px-5">

        <div className="max-w-7xl mx-auto">

          <h2 className="text-3xl font-bold text-center mb-10">
            Why Choose PlaySlot?
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

            {[
              {
                Icon: CalendarCheck,
                title: 'Easy Booking',
                text: 'Find and reserve your preferred time slot.'
              },
              {
                Icon: ShieldCheck,
                title: 'Approved Venue Owners',
                text: 'Browse venues managed by admin-approved owners.'
              },
              {
                Icon: Zap,
                title: 'Instant Confirmation',
                text: 'Receive confirmation after successful checkout.'
              }
            ].map(({ Icon, title, text }) => (

              <div
                key={title}
                className="bg-white rounded-2xl p-8 text-center"
              >

                <Icon
                  size={40}
                  className="mx-auto text-green-600 mb-4"
                />

                <h3 className="text-xl font-bold">
                  {title}
                </h3>

                <p className="text-gray-500 mt-3">
                  {text}
                </p>

              </div>

            ))}

          </div>

        </div>

      </section>

      <Footer />

    </>
  )
}