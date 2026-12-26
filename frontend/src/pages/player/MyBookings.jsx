import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  CalendarDays,
  Clock,
  MapPin,
  Search,
  Ticket,
  ArrowRight,
} from "lucide-react";

import toast from "react-hot-toast";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Loader from "../../components/Loader";

import {
  getMyBookings,
  cancelBooking,
} from "../../api/bookingApi";

import {
  getRemainingSeconds,
} from "../../components/ReservationTimer";

import {
  timeToMinutes,
  formatTime,
  formatDuration,
} from "../../utils/bookingPrice";

import {
  getErrorMessage,
} from "../../utils/error";

const filters = [
  { value: "ALL", label: "All Bookings" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "PENDING_PAYMENT", label: "Pending Payment" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "EXPIRED", label: "Expired" },
];

const statusColors = {
  CONFIRMED: "bg-green-100 text-green-800",
  PENDING_PAYMENT: "bg-amber-100 text-amber-800",
  CANCELLED: "bg-red-100 text-red-800",
  EXPIRED: "bg-slate-200 text-slate-700",
};

function isUpcoming(booking) {
  const start = new Date(
    `${booking.date}T${booking.startTime}+05:30`
  );

  return start.getTime() > Date.now();
}

function getDisplayStatus(booking) {
  if (
    booking.status === "PENDING_PAYMENT" &&
    getRemainingSeconds(booking) === 0
  ) {
    return "EXPIRED";
  }

  return booking.status;
}

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [filter, setFilter] = useState("ALL");

  const [search, setSearch] = useState("");

  const [cancelling, setCancelling] = useState(null);

  const [, setTick] = useState(0);

  // Load all player bookings

  async function loadBookings() {
    setLoading(true);
    setError("");

    try {
      const data = await getMyBookings();

      setBookings(data);

    } catch (err) {

      setError(getErrorMessage(err));

    } finally {

      setLoading(false);

    }
  }

  useEffect(() => {
    loadBookings();

    const interval = setInterval(() => {
      setTick((previous) => previous + 1);
    }, 1000);

    return () => clearInterval(interval);

  }, []);

  // Cancel booking

  async function handleCancel(booking) {
    if (cancelling !== null) return;

    const confirmed = window.confirm(
      `Cancel booking #${booking.id}?`
    );

    if (!confirmed) return;

    setCancelling(booking.id);

    try {

      await cancelBooking(booking.id);

      setBookings((previous) =>
        previous.map((item) =>
          item.id === booking.id
            ? { ...item, status: "CANCELLED" }
            : item
        )
      );

      toast.success("Booking cancelled successfully");

    } catch (err) {

      toast.error(getErrorMessage(err));

      await loadBookings();

    } finally {

      setCancelling(null);

    }
  }

  // Search and filter

  const filteredBookings = bookings
    .filter((booking) => {

      const status = getDisplayStatus(booking);

      const matchesStatus =
        filter === "ALL" ||
        status === filter;

      const query = search
        .trim()
        .toLowerCase();

      const matchesSearch =
        booking.venueName
          ?.toLowerCase()
          .includes(query) ||
        String(booking.id).includes(query);

      return matchesStatus && matchesSearch;

    })
    .sort((a, b) => b.id - a.id);

  const confirmedCount = bookings.filter(
    (item) => item.status === "CONFIRMED"
  ).length;

  const pendingCount = bookings.filter(
    (item) =>
      getDisplayStatus(item) === "PENDING_PAYMENT"
  ).length;

  const upcomingCount = bookings.filter(
    (item) =>
      item.status === "CONFIRMED" &&
      isUpcoming(item)
  ).length;

  return (
    <div className="min-h-screen bg-slate-50">

      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-10">

        {/* Page heading */}

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div>

            <h1 className="text-3xl font-bold text-slate-900">
              My Bookings
            </h1>

            <p className="mt-2 text-slate-500">
              View and manage your playing sessions.
            </p>

          </div>

          <Link
            to="/venues"
            className="rounded-xl bg-green-800 px-5 py-3 font-medium text-white"
          >
            Book a Venue
          </Link>

        </div>

        {/* Booking statistics */}

        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">

          {[
            {
              label: "Total Bookings",
              value: bookings.length,
            },
            {
              label: "Confirmed",
              value: confirmedCount,
            },
            {
              label: "Upcoming",
              value: upcomingCount,
            },
            {
              label: "Pending Payment",
              value: pendingCount,
            },
          ].map((item) => (

            <div
              key={item.label}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >

              <p className="text-sm text-slate-500">
                {item.label}
              </p>

              <p className="mt-2 text-3xl font-bold text-green-800">
                {item.value}
              </p>

            </div>

          ))}

        </div>

        {/* Search */}

        <div className="mt-8 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">

          <Search
            size={20}
            className="text-slate-400"
          />

          <input
            type="text"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="Search venue or booking ID..."
            className="w-full bg-transparent outline-none"
          />

        </div>

        {/* Status filters */}

        <div className="mt-5 flex flex-wrap gap-2">

          {filters.map((item) => (

            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                filter === item.value
                  ? "bg-green-800 text-white"
                  : "border border-slate-200 bg-white text-slate-600"
              }`}
            >

              {item.label}

            </button>

          ))}

        </div>

        {/* Booking list */}

        <div className="mt-6">

          {loading ? (

            <Loader />

          ) : error ? (

            <div className="rounded-xl bg-red-50 p-6 text-red-700">

              <p>{error}</p>

              <button
                type="button"
                onClick={loadBookings}
                className="mt-3 underline"
              >
                Try Again
              </button>

            </div>

          ) : filteredBookings.length === 0 ? (

            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">

              <Ticket
                size={48}
                className="mx-auto text-slate-400"
              />

              <h2 className="mt-4 text-xl font-bold">
                No bookings found
              </h2>

              <p className="mt-2 text-slate-500">
                Book a venue or change your filters.
              </p>

              <Link
                to="/venues"
                className="mt-5 inline-block rounded-xl bg-green-800 px-5 py-3 text-white"
              >
                Explore Venues
              </Link>

            </div>

          ) : (

            <div className="grid gap-5 md:grid-cols-2">

              {filteredBookings.map((booking) => {

                const status =
                  getDisplayStatus(booking);

                const pending =
                  status === "PENDING_PAYMENT";

                const canCancel =
                  pending ||
                  (
                    status === "CONFIRMED" &&
                    isUpcoming(booking)
                  );

                const start = timeToMinutes(
                  booking.startTime
                );

                const end = timeToMinutes(
                  booking.endTime
                );

                return (

                  <article
                    key={booking.id}
                    className="rounded-2xl border border-slate-200 bg-white p-6"
                  >

                    <div className="flex flex-wrap items-center justify-between gap-2">

                      <span className="text-sm text-slate-500">
                        Booking #{booking.id}
                      </span>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          statusColors[status] ||
                          "bg-slate-100"
                        }`}
                      >

                        {status.replaceAll("_", " ")}

                      </span>

                    </div>

                    <h2 className="mt-4 text-xl font-bold text-slate-900">
                      {booking.venueName}
                    </h2>

                    <div className="mt-4 space-y-3 text-sm text-slate-600">

                      <div className="flex items-center gap-2">

                        <MapPin size={18} />

                        {booking.venueName}

                      </div>

                      <div className="flex items-center gap-2">

                        <CalendarDays size={18} />

                        {booking.date}

                      </div>

                      <div className="flex items-center gap-2">

                        <Clock size={18} />

                        {formatTime(start)}
                        {" – "}
                        {formatTime(end)}

                      </div>

                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4">

                      <div>

                        <p className="text-xs text-slate-500">
                          Duration
                        </p>

                        <p className="font-semibold">
                          {formatDuration(end - start)}
                        </p>

                      </div>

                      <div className="text-right">

                        <p className="text-xs text-slate-500">
                          Booking Amount
                        </p>

                        <p className="text-xl font-bold text-green-800">

                          ₹{Number(
                            booking.totalAmount
                          ).toLocaleString("en-IN")}

                        </p>

                      </div>

                    </div>

                    {pending && (

                      <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">

                        Complete payment within{" "}

                        {Math.floor(
                          getRemainingSeconds(booking) / 60
                        )}m{" "}

                        {getRemainingSeconds(booking) % 60}s

                      </div>

                    )}

                    <div className="mt-5 flex flex-wrap gap-3">

                      <Link
                        to={`/player/bookings/${booking.id}/summary`}
                        className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-800 px-4 py-3 text-sm font-medium text-white"
                      >

                        {pending
                          ? "Continue Payment"
                          : "View Details"}

                        <ArrowRight size={16} />

                      </Link>

                      {canCancel && (

                        <button
                          type="button"
                          disabled={cancelling !== null}
                          onClick={() =>
                            handleCancel(booking)
                          }
                          className="rounded-lg border border-red-200 px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >

                          {cancelling === booking.id
                            ? "Cancelling..."
                            : "Cancel"}

                        </button>

                      )}

                    </div>

                  </article>

                );

              })}

            </div>

          )}

        </div>

      </main>

      <Footer />

    </div>
  );
}