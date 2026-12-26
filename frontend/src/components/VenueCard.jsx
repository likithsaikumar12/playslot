import { Link } from 'react-router-dom'
import { MapPin, ArrowRight, Trophy } from 'lucide-react'

export default function VenueCard({ venue }) {

  return (
    <div className="bg-white rounded-2xl overflow-hidden border border-gray-200 shadow-sm hover:shadow-xl transition-shadow">

      <div className="h-48 bg-slate-900 relative">

        {venue.imageUrl ? (

          <img
            src={venue.imageUrl}
            alt={venue.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none'
            }}
          />

        ) : (

          <div className="h-full flex items-center justify-center">
            <Trophy size={60} className="text-green-400" />
          </div>

        )}

        <span className="absolute top-3 left-3 bg-green-600 text-white text-xs font-semibold px-3 py-1 rounded-full">

          {venue.sportType?.replaceAll('_', ' ')}

        </span>

      </div>

      <div className="p-5">

        <h3 className="text-xl font-bold text-slate-900">
          {venue.name}
        </h3>

        <div className="flex items-center gap-2 text-gray-500 mt-2 text-sm">
          <MapPin size={16} />
          {venue.city}
        </div>

        <p className="text-gray-500 text-sm mt-3 line-clamp-2">
          {venue.description || 'Discover this sports venue.'}
        </p>

        <div className="flex items-center justify-between border-t border-gray-100 mt-5 pt-4">

          <div>

            <span className="text-xl font-bold text-green-700">
              ₹{venue.pricePerHour}
            </span>

            <span className="text-gray-500 text-sm">
              /hour
            </span>

          </div>

          <Link
            to={`/venues/${venue.id}`}
            className="flex items-center gap-2 bg-slate-900 hover:bg-green-600 text-white px-4 py-2 rounded-lg text-sm"
          >
            View Venue
            <ArrowRight size={16} />
          </Link>

        </div>

      </div>

    </div>
  )
}