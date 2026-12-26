import { useEffect, useState } from "react";

import {
  useParams,
  useNavigate,
  Link,
} from "react-router-dom";

import {
  MapPin,
  Trophy,
  CalendarDays,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";

import toast from "react-hot-toast";

import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import Loader from "../components/Loader";
import TimeRangeSlider from "../components/TimeRangeSlider";

import { useAuth } from "../context/AuthContext";

import {
  getVenueById,
  getVenueAvailability,
} from "../api/venueApi";

import {
  createFlexibleBooking,
} from "../api/bookingApi";

import {
  timeToMinutes,
  minutesToTime,
  calculateBookingPrice,
} from "../utils/bookingPrice";

import { getErrorMessage } from "../utils/error";

function getDate(offset = 0) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const value = (type) =>
    today.find((part) => part.type === type).value;

  const date = new Date(
    `${value("year")}-${value("month")}-${value("day")}T00:00:00Z`
  );

  date.setUTCDate(date.getUTCDate() + offset);

  return date.toISOString().slice(0, 10);
}

function getInitialRange(data) {
  const minimum = data.minimumBookingMinutes || 30;
  const step = data.intervalMinutes || 15;

  const opening = timeToMinutes(data.openingTime);
  const closing = timeToMinutes(data.closingTime);

  for (
    let start = opening;
    start + minimum <= closing;
    start += step
  ) {
    const result = calculateBookingPrice(
      data.segments,
      start,
      start + minimum
    );

    if (result.valid) {
      return {
        start,
        end: start + minimum,
      };
    }
  }

  return null;
}

export default function VenueDetails() {
  const { id } = useParams();

  const navigate = useNavigate();

  const { user } = useAuth();

  const [venue, setVenue] = useState(null);

  const [availability, setAvailability] =
    useState(null);

  const [date, setDate] = useState(getDate());

  const [selection, setSelection] = useState(null);

  const [loading, setLoading] = useState(true);

  const [availabilityLoading, setAvailabilityLoading] =
    useState(true);

  const [bookingLoading, setBookingLoading] =
    useState(false);

  const [venueError, setVenueError] = useState("");

  const [availabilityError, setAvailabilityError] =
    useState("");

  const [refreshKey, setRefreshKey] = useState(0);

  // Load venue information

  useEffect(() => {
    let active = true;

    setLoading(true);
    setVenueError("");

    getVenueById(id)
      .then((data) => {
        if (active) setVenue(data);
      })
      .catch((error) => {
        if (active) {
          setVenueError(getErrorMessage(error));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  // Load dynamic availability

  useEffect(() => {
    let active = true;

    setAvailabilityLoading(true);
    setAvailability(null);
    setSelection(null);
    setAvailabilityError("");

    getVenueAvailability(id, date)
      .then((data) => {
        if (!active) return;

        setAvailability(data);

        if (data.open) {
          setSelection(getInitialRange(data));
        }
      })
      .catch((error) => {
        if (active) {
          setAvailabilityError(
            getErrorMessage(error)
          );
        }
      })
      .finally(() => {
        if (active) {
          setAvailabilityLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id, date, refreshKey]);

  const pricing =
    availability && selection
      ? calculateBookingPrice(
          availability.segments,
          selection.start,
          selection.end
        )
      : { valid: false, total: 0 };

  // Create flexible booking

  async function handleBooking() {
    if (bookingLoading) return;

    if (!user) {
      toast.error("Please login to book a venue");

      navigate("/login");

      return;
    }

    if (user.role !== "PLAYER") {
      toast.error("Only players can book venues");

      return;
    }

    if (!selection || !pricing.valid) {
      toast.error("Select an available time range");

      return;
    }

    setBookingLoading(true);

    try {
      const booking = await createFlexibleBooking({

        venueId: Number(id),

        date,

        startTime: minutesToTime(
          selection.start
        ),

        endTime: minutesToTime(
          selection.end
        ),

      });

      toast.success("Time reserved successfully");

      navigate(
        `/player/bookings/${booking.id}/summary`
      );

    } catch (error) {

      toast.error(getErrorMessage(error));

      setRefreshKey((previous) => previous + 1);

    } finally {

      setBookingLoading(false);

    }
  }

  return (
    <div className="min-h-screen bg-slate-50">

      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8">

        <Link
          to="/venues"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-slate-600"
        >
          <ArrowLeft size={18} />

          Back to venues

        </Link>

        {loading ? (

          <Loader />

        ) : venueError || !venue ? (

          <div className="rounded-xl bg-red-50 p-5 text-red-700">
            {venueError || "Venue not found"}
          </div>

        ) : (

          <div className="grid gap-8 lg:grid-cols-2">

            {/* Venue information */}

            <section>

              <div className="flex h-72 items-center justify-center overflow-hidden rounded-2xl bg-green-100">

                {venue.imageUrl ? (

                  <img
                    src={venue.imageUrl}
                    alt={venue.name}
                    className="h-full w-full object-cover"
                  />

                ) : (

                  <Trophy
                    size={72}
                    className="text-green-700"
                  />

                )}

              </div>

              <div className="mt-6">

                <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800">

                  {venue.sportType?.replaceAll("_", " ")}

                </span>

                <h1 className="mt-4 text-3xl font-bold text-slate-900">
                  {venue.name}
                </h1>

                <p className="mt-3 flex items-center gap-2 text-slate-600">

                  <MapPin size={18} />

                  {venue.address}, {venue.city}

                </p>

                <p className="mt-5 leading-relaxed text-slate-600">
                  {venue.description}
                </p>

                <div className="mt-6 flex items-center gap-2 text-green-700">

                  <ShieldCheck size={20} />

                  Verified venue

                </div>

              </div>

            </section>

            {/* Booking section */}

            <section>

              <div className="mb-4 rounded-2xl bg-green-950 p-6 text-white">

                <p className="text-sm text-green-300">
                  FIND YOUR TIME
                </p>

                <h2 className="mt-2 text-2xl font-bold">
                  Reserve your game
                </h2>

                <p className="mt-2 text-sm text-green-100">
                  Choose your date and playing duration.
                </p>

              </div>

              {/* Date selector */}

              <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4">

                <label className="mb-2 flex items-center gap-2 font-medium">

                  <CalendarDays size={18} />

                  Select date

                </label>

                <input
                  type="date"
                  value={date}
                  min={getDate()}
                  max={getDate(30)}
                  disabled={bookingLoading}
                  onChange={(event) => {
                    if (!event.target.value) return;

                    setSelection(null);
                    setAvailability(null);
                    setAvailabilityLoading(true);
                    setDate(event.target.value);
                  }}
                  className="w-full rounded-lg border border-slate-300 p-3"
                />

              </div>

              {/* Availability timeline */}

              {availabilityLoading ? (

                <Loader />

              ) : availabilityError ? (

                <div className="rounded-xl bg-red-50 p-4 text-red-700">
                  {availabilityError}
                </div>

              ) : !availability?.open ? (

                <div className="rounded-xl bg-white p-6 text-center">

                  <h3 className="font-bold">
                    Venue closed
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Please select another date.
                  </p>

                </div>

              ) : !selection ? (

                <div className="rounded-xl bg-white p-6 text-center">

                  <h3 className="font-bold">
                    No available timings
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Try choosing another date.
                  </p>

                </div>

              ) : (

                <TimeRangeSlider

                  availability={availability}

                  start={selection.start}

                  end={selection.end}

                  onChange={(start, end) => {
                    if (!bookingLoading) {
                      setSelection({ start, end });
                    }
                  }}

                />

              )}

              {/* Booking button */}

              <button
                type="button"
                disabled={
                  !pricing.valid ||
                  bookingLoading ||
                  availabilityLoading
                }
                onClick={handleBooking}
                className="mt-5 w-full rounded-xl bg-green-800 py-4 font-semibold text-white transition hover:bg-green-900 disabled:cursor-not-allowed disabled:opacity-50"
              >

                {bookingLoading
                  ? "Reserving..."
                  : !user
                    ? "Login to Book"
                    : "Reserve Now"}

              </button>

              <p className="mt-3 text-center text-xs text-slate-500">
                Complete payment within 10 minutes
                of reserving your time, or before
                your selected start time if earlier.
              </p>

            </section>

          </div>

        )}

      </main>

      <Footer />

    </div>
  );
}