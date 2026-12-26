import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'

import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import VenueCard from '../components/VenueCard'
import Loader from '../components/Loader'

import { getAllVenues } from '../api/venueApi'
import { getErrorMessage } from '../utils/error'

export default function Venues() {

  const [params, setParams] = useSearchParams()

  const [venues, setVenues] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sort, setSort] = useState('default')

  const city = params.get('city') || ''
  const sport = params.get('sport') || ''

  const updateFilter = (key, value) => {

    const next = new URLSearchParams(params)

    if (value) {
      next.set(key, value)
    } else {
      next.delete(key)
    }

    setParams(next)
  }

  useEffect(() => {

    const loadVenues = async () => {

      try {
        setVenues(await getAllVenues())
      } catch (error) {
        toast.error(getErrorMessage(error))
      } finally {
        setLoading(false)
      }

    }

    loadVenues()

  }, [])

  const filteredVenues = venues.filter((venue) => {

    const matchesName = venue.name
      .toLowerCase()
      .includes(search.trim().toLowerCase())

    const matchesCity = venue.city
      .toLowerCase()
      .includes(city.trim().toLowerCase())

    const matchesSport =
      !sport || venue.sportType === sport

    const matchesPrice =
      !maxPrice ||
      Number(venue.pricePerHour) <= Number(maxPrice)

    return (
      matchesName &&
      matchesCity &&
      matchesSport &&
      matchesPrice
    )
  })

  if (sort === 'low') {
    filteredVenues.sort(
      (a, b) => a.pricePerHour - b.pricePerHour
    )
  }

  if (sort === 'high') {
    filteredVenues.sort(
      (a, b) => b.pricePerHour - a.pricePerHour
    )
  }

  const inputClass =
    'w-full border border-gray-300 rounded-lg px-3 py-3 bg-white outline-none focus:border-green-500'

  return (
    <>

      <Navbar />

      <main className="max-w-7xl mx-auto px-5 py-10 min-h-screen">

        <h1 className="text-4xl font-bold">
          Explore Venues
        </h1>

        <p className="text-gray-500 mt-2">
          Discover and book your favourite sports venues.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 mt-8">

          {/* Filters */}

          <aside className="bg-white border border-gray-200 rounded-xl p-5 h-fit space-y-5">

            <h2 className="text-xl font-bold">
              Filters
            </h2>

            <div>
              <label className="block mb-2">Venue Name</label>

              <input
                className={inputClass}
                placeholder="Search venues"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div>
              <label className="block mb-2">City</label>

              <input
                className={inputClass}
                placeholder="Enter city"
                value={city}
                onChange={(e) => updateFilter('city', e.target.value)}
              />
            </div>

            <div>
              <label className="block mb-2">Sport</label>

              <select
                className={inputClass}
                value={sport}
                onChange={(e) => updateFilter('sport', e.target.value)}
              >

                <option value="">All Sports</option>

                {[
                  'CRICKET',
                  'FOOTBALL',
                  'BADMINTON',
                  'TENNIS',
                  'BASKETBALL',
                  'VOLLEYBALL',
                  'PICKLEBALL',
                  'MULTI_SPORT',
                  'OTHER'
                ].map((item) => (

                  <option key={item} value={item}>
                    {item.replaceAll('_', ' ')}
                  </option>

                ))}

              </select>
            </div>

            <div>
              <label className="block mb-2">
                Maximum price per hour (₹)
              </label>

              <input
                type="number"
                min="1"
                className={inputClass}
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Any price"
              />
            </div>

            <button
              onClick={() => {
                setParams({})
                setSearch('')
                setMaxPrice('')
                setSort('default')
              }}
              className="w-full border border-green-600 text-green-700 rounded-lg py-2"
            >
              Clear Filters
            </button>

          </aside>

          {/* Venue Results */}

          <section className="lg:col-span-3">

            <div className="flex items-center justify-between gap-3 mb-6">

              <p className="text-gray-600">
                {filteredVenues.length} venues found
              </p>

              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="border border-gray-300 bg-white rounded-lg p-2"
              >
                <option value="default">Default</option>
                <option value="low">Price: Low to High</option>
                <option value="high">Price: High to Low</option>
              </select>

            </div>

            {loading ? (

              <Loader />

            ) : filteredVenues.length === 0 ? (

              <div className="bg-white rounded-xl p-12 text-center">

                <h3 className="text-xl font-semibold">
                  No venues found
                </h3>

                <p className="text-gray-500 mt-2">
                  Try changing your search filters.
                </p>

              </div>

            ) : (

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">

                {filteredVenues.map((venue) => (

                  <VenueCard key={venue.id} venue={venue} />

                ))}

              </div>

            )}

          </section>

        </div>

      </main>

      <Footer />

    </>
  )
}