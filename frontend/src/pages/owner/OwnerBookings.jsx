import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  IndianRupee,
  CheckCircle,
  Clock,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Loader from "../../components/Loader";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/error";

import {
  getOwnerBookings,
  getOwnerVenues,
} from "../../api/ownerApi";

const statusColors = {
  CONFIRMED: "bg-green-100 text-green-800",
  PENDING_PAYMENT: "bg-yellow-100 text-yellow-800",
  CANCELLED: "bg-red-100 text-red-800",
  EXPIRED: "bg-gray-100 text-gray-700",
};

export default function OwnerBookings() {
  const { user } = useAuth();

  const [bookings, setBookings] = useState([]);
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [venueId, setVenueId] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [date, setDate] = useState("");

  const allowed = user?.approved && user?.enabled;

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [bookingData, venueData] =
        await Promise.all([
          getOwnerBookings(),
          getOwnerVenues(),
        ]);

      setBookings(bookingData);
      setVenues(venueData);
    } catch (error) {
      const message = getErrorMessage(error);
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (allowed) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [allowed]);

  const confirmed = bookings.filter(
    (booking) => booking.status === "CONFIRMED"
  );

  const pending = bookings.filter(
    (booking) => booking.status === "PENDING_PAYMENT"
  );

  const totalRevenue = confirmed.reduce(
    (sum, booking) =>
      sum + Number(booking.totalAmount),
    0
  );

  const upcoming = confirmed.filter((booking) => {
    const start = new Date(
      `${booking.date}T${booking.startTime}+05:30`
    );

    return start.getTime() > Date.now();
  });

  const filteredBookings = bookings
    .filter((booking) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        String(booking.id).includes(query) ||
        (booking.playerName || "")
          .toLowerCase()
          .includes(query) ||
        (booking.venueName || "")
          .toLowerCase()
          .includes(query);

      const matchesVenue =
        venueId === "ALL" ||
        String(booking.venueId) === venueId;

      const matchesStatus =
        status === "ALL" ||
        booking.status === status;

      const matchesDate =
        !date || booking.date === date;

      return (
        matchesSearch &&
        matchesVenue &&
        matchesStatus &&
        matchesDate
      );
    })
    .sort((a, b) => b.id - a.id);

  const stats = [
    {
      title: "Total Bookings",
      value: bookings.length,
      icon: CalendarDays,
    },
    {
      title: "Confirmed Bookings",
      value: confirmed.length,
      icon: CheckCircle,
    },
    {
      title: "Upcoming Bookings",
      value: upcoming.length,
      icon: Clock,
    },
    {
      title: "Confirmed Booking Value",
      value: `₹${totalRevenue.toLocaleString("en-IN")}`,
      icon: IndianRupee,
    },
  ];

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-green-700";

  return (
    <div className="min-h-screen bg-stone-50">
      <Navbar />

      <main className="max-w-7xl mx-auto px-5 py-10 min-h-[75vh]">

        <Link
          to="/owner/dashboard"
          className="inline-flex items-center gap-2 text-gray-600 mb-6"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {!allowed ? (
          <div className="bg-white border rounded-xl p-8 text-center">
            Your account must be active and approved.
          </div>
        ) : (
          <>
            {/* Header */}

            <div className="bg-green-950 text-white rounded-2xl p-8 mb-8">

              <p className="text-green-300 text-sm font-semibold">
                PLAYSLOT BUSINESS
              </p>

              <h1 className="text-3xl font-bold mt-3">
                Bookings & Revenue
              </h1>

              <p className="text-green-200 mt-2">
                Monitor reservations across your venues.
              </p>

            </div>

            {loading ? (
              <Loader />
            ) : error ? (
              <div className="bg-white border rounded-xl p-8 text-center">

                <p className="text-red-700">{error}</p>

                <button
                  onClick={loadData}
                  className="mt-4 bg-green-900 text-white px-5 py-2 rounded-lg"
                >
                  Retry
                </button>

              </div>
            ) : (
              <>
                {/* Statistics */}

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

                  {stats.map((item) => {
                    const Icon = item.icon;

                    return (
                      <div
                        key={item.title}
                        className="bg-white border border-gray-200 rounded-xl p-5"
                      >

                        <Icon
                          size={25}
                          className="text-green-800 mb-4"
                        />

                        <p className="text-sm text-gray-500">
                          {item.title}
                        </p>

                        <h2 className="text-2xl font-bold mt-2">
                          {item.value}
                        </h2>

                      </div>
                    );
                  })}

                </div>

                {/* Pending Payment Notice */}

                {pending.length > 0 && (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 mb-6">

                    <p className="text-yellow-800 font-medium">
                      {pending.length} booking(s) awaiting payment.
                    </p>

                  </div>
                )}

                {/* Filters */}

                <div className="bg-white border rounded-xl p-5 mb-6">

                  <div className="flex justify-between items-center mb-5">

                    <h2 className="text-xl font-bold">
                      Booking History
                    </h2>

                    <button
                      onClick={loadData}
                      className="flex items-center gap-2 text-green-800"
                    >
                      <RefreshCw size={17} />
                      Refresh
                    </button>

                  </div>

                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">

                    <input
                      placeholder="Search player or booking..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className={inputClass}
                    />

                    <select
                      value={venueId}
                      onChange={(e) => setVenueId(e.target.value)}
                      className={inputClass}
                    >

                      <option value="ALL">All Venues</option>

                      {venues.map((venue) => (
                        <option
                          key={venue.id}
                          value={venue.id}
                        >
                          {venue.name}
                        </option>
                      ))}

                    </select>

                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className={inputClass}
                    >

                      <option value="ALL">All Statuses</option>
                      <option value="CONFIRMED">Confirmed</option>
                      <option value="PENDING_PAYMENT">Pending Payment</option>
                      <option value="CANCELLED">Cancelled</option>
                      <option value="EXPIRED">Expired</option>

                    </select>

                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className={inputClass}
                    />

                  </div>

                  <div className="flex justify-between items-center mt-4">

                    <p className="text-sm text-gray-500">
                      {filteredBookings.length} bookings found
                    </p>

                    <button
                      onClick={() => {
                        setSearch("");
                        setVenueId("ALL");
                        setStatus("ALL");
                        setDate("");
                      }}
                      className="text-green-700 text-sm font-semibold"
                    >
                      Clear Filters
                    </button>

                  </div>

                </div>

                {/* Booking Table */}

                <div className="bg-white border rounded-xl overflow-hidden">

                  {filteredBookings.length === 0 ? (
                    <div className="text-center p-12">

                      <CalendarDays
                        size={45}
                        className="mx-auto text-gray-400 mb-4"
                      />

                      <h2 className="text-xl font-bold">
                        No bookings found
                      </h2>

                    </div>
                  ) : (
                    <div className="overflow-x-auto">

                      <table className="w-full text-left whitespace-nowrap">

                        <thead className="bg-gray-100 text-sm">

                          <tr>
                            <th className="p-4">Booking ID</th>
                            <th className="p-4">Player</th>
                            <th className="p-4">Venue</th>
                            <th className="p-4">Date</th>
                            <th className="p-4">Time</th>
                            <th className="p-4">Amount</th>
                            <th className="p-4">Status</th>
                          </tr>

                        </thead>

                        <tbody>

                          {filteredBookings.map((booking) => (
                            <tr
                              key={booking.id}
                              className="border-t border-gray-200 hover:bg-gray-50"
                            >

                              <td className="p-4 font-semibold">
                                #{booking.id}
                              </td>

                              <td className="p-4">
                                {booking.playerName}
                              </td>

                              <td className="p-4">
                                {booking.venueName}
                              </td>

                              <td className="p-4">
                                {booking.date}
                              </td>

                              <td className="p-4">
                                {booking.startTime?.slice(0, 5)}
                                {" - "}
                                {booking.endTime?.slice(0, 5)}
                              </td>

                              <td className="p-4 font-semibold">
                                ₹{booking.totalAmount}
                              </td>

                              <td className="p-4">

                                <span
                                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                    statusColors[booking.status] ||
                                    "bg-gray-100"
                                  }`}
                                >
                                  {booking.status.replaceAll("_", " ")}
                                </span>

                              </td>

                            </tr>
                          ))}

                        </tbody>

                      </table>

                    </div>
                  )}

                </div>

                {/* Venue-wise Revenue */}

                <h2 className="text-2xl font-bold mt-10 mb-5">
                  Venue-wise Booking Value
                </h2>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">

                  {venues.map((venue) => {
                    const venueBookings = confirmed.filter(
                      (booking) =>
                        String(booking.venueId) === String(venue.id)
                    );

                    const revenue = venueBookings.reduce(
                      (sum, booking) =>
                        sum + Number(booking.totalAmount),
                      0
                    );

                    return (
                      <div
                        key={venue.id}
                        className="bg-white border rounded-xl p-6"
                      >

                        <h3 className="font-bold text-lg">
                          {venue.name}
                        </h3>

                        <p className="text-gray-500 text-sm mt-2">
                          {venueBookings.length} confirmed bookings
                        </p>

                        <p className="text-3xl font-bold text-green-800 mt-4">
                          ₹{revenue.toLocaleString("en-IN")}
                        </p>

                      </div>
                    );
                  })}

                </div>
              </>
            )}
          </>
        )}

      </main>

      <Footer />
    </div>
  );
}