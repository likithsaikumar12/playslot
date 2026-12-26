import { useEffect, useState } from "react";

import {
    Building2,
    CalendarDays,
    IndianRupee,
    CheckCircle,
    Clock,
    AlertCircle,
    Trophy,
} from "lucide-react";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Loader from "../../components/Loader";

import { useAuth } from "../../context/AuthContext";

import {
    getOwnerVenues,
    getOwnerBookings,
} from "../../api/ownerApi";

import { getErrorMessage } from "../../utils/error";

const statusColors = {
    CONFIRMED: "bg-green-100 text-green-800",
    PENDING_PAYMENT: "bg-amber-100 text-amber-800",
    CANCELLED: "bg-red-100 text-red-800",
    EXPIRED: "bg-slate-200 text-slate-700",
};

export default function OwnerDashboard() {
    const { user } = useAuth();

    const [venues, setVenues] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;

        async function loadDashboard() {
            if (!user?.approved || !user?.enabled) {
                setLoading(false);
                return;
            }

            setLoading(true);
            setError("");

            try {
                const [venueData, bookingData] = await Promise.all([
                    getOwnerVenues(),
                    getOwnerBookings(),
                ]);

                if (active) {
                    setVenues(venueData);
                    setBookings(bookingData);
                }
            } catch (err) {
                if (active) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }

        loadDashboard();

        return () => {
            active = false;
        };
    }, [user?.approved, user?.enabled]);

    const activeVenues = venues.filter(
        (venue) => venue.active
    ).length;

    const confirmedBookings = bookings.filter(
        (booking) => booking.status === "CONFIRMED"
    );

    const confirmedValue = confirmedBookings.reduce(
        (total, booking) =>
            total + (Number(booking.totalAmount) || 0),
        0
    );

    const now = new Date();
    const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
    const monthKey = today.slice(0, 7);
    const todayBookings = bookings.filter((booking) => booking.date === today);
    const todayConfirmed = todayBookings.filter((booking) => booking.status === "CONFIRMED");
    const upcoming = confirmedBookings.filter((booking) => typeof booking.date === "string" && booking.date >= today).length;
    const monthValue = confirmedBookings.filter((booking) => booking.date?.slice(0, 7) === monthKey)
        .reduce((total, booking) => total + (Number(booking.totalAmount) || 0), 0);
    const confirmationRate = bookings.length ? Math.round(confirmedBookings.length / bookings.length * 100) : 0;

    const recentBookings = [...bookings]
        .sort((a, b) => b.id - a.id)
        .slice(0, 5);

    const stats = [
        {
            label: "Total Venues",
            value: venues.length,
            icon: Building2,
            color: "bg-blue-50 text-blue-700",
        },
        {
            label: "Active Venues",
            value: activeVenues,
            icon: CheckCircle,
            color: "bg-green-50 text-green-700",
        },
        {
            label: "Total Bookings",
            value: bookings.length,
            icon: CalendarDays,
            color: "bg-purple-50 text-purple-700",
        },
        {
            label: "Confirmed Booking Value",
            value: `₹${confirmedValue.toLocaleString("en-IN")}`,
            icon: IndianRupee,
            color: "bg-amber-50 text-amber-700",
        },
    ];

    return (
        <div className="min-h-screen flex flex-col bg-[#f5f8f6] text-slate-900">

            <Navbar />

            <main className="mx-auto max-w-7xl w-full flex-1 px-4 py-8 sm:px-6">

                {/* Welcome section */}

                <div className="rounded-3xl bg-gradient-to-br from-[#103b2b] to-[#17684b] p-6 text-white md:p-9">

                    <p className="text-sm font-medium text-green-300">
                        Owner dashboard
                    </p>

                    <h1 className="mt-3 text-3xl font-bold">
                        Welcome, {user?.fullName || "Owner"}
                    </h1>

                    <p className="mt-2 text-green-200">
                        Your venue portfolio and reservation activity at a glance.
                    </p>

                </div>

                {!user?.enabled ? (

                    <div className="mt-6 rounded-xl bg-red-50 p-6 text-red-800">

                        <AlertCircle size={30} />

                        <h2 className="mt-3 text-xl font-bold">
                            Account Disabled
                        </h2>

                        <p className="mt-2">
                            Contact the administrator for assistance.
                        </p>

                    </div>

                ) : !user?.approved ? (

                    <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 text-amber-800">

                        <Clock size={30} />

                        <h2 className="mt-3 text-xl font-bold">
                            Verification Pending
                        </h2>

                        <p className="mt-2">
                            Your account is awaiting administrator approval.
                            Venue management will become available after approval.
                        </p>

                    </div>

                ) : loading ? (

                    <Loader />

                ) : error ? (

                    <div className="mt-6 rounded-xl bg-red-50 p-5 text-red-700">
                        {error}
                    </div>

                ) : (

                    <>

                        {/* Statistics */}

                        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">

                            {stats.map((item) => {
                                const Icon = item.icon;

                                return (

                                    <div
                                        key={item.label}
                                        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
                                    >

                                        <div className={`inline-flex rounded-xl p-3 ${item.color}`}>
                                            <Icon size={24} />
                                        </div>

                                        <p className="mt-4 text-sm text-slate-500">
                                            {item.label}
                                        </p>

                                        <h2 className="mt-2 break-words text-2xl font-bold">
                                            {item.value}
                                        </h2>

                                    </div>

                                );
                            })}

                        </div>

                        <section className="mt-6 grid gap-4 lg:grid-cols-3" aria-label="Business overview">
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                <div className="flex items-center justify-between"><h2 className="font-bold text-lg">Today's bookings</h2><CalendarDays className="text-green-700" size={22} /></div>
                                <p className="mt-4 text-3xl font-bold text-green-950">{todayBookings.length}</p>
                                <p className="mt-2 text-sm text-slate-600">{todayConfirmed.length} confirmed today · {upcoming} confirmed from today onward</p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                <div className="flex items-center justify-between"><h2 className="font-bold text-lg">This month's value</h2><IndianRupee className="text-green-700" size={22} /></div>
                                <p className="mt-4 text-3xl font-bold text-green-950 break-words">₹{monthValue.toLocaleString("en-IN")}</p>
                                <p className="mt-2 text-sm text-slate-600">Confirmed reservations by booking date, not payment revenue.</p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                <h2 className="font-bold text-lg">Confirmation rate</h2>
                                <p className="mt-4 text-3xl font-bold text-green-950">{bookings.length ? `${confirmationRate}%` : "—"}</p>
                                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                                    <div className="h-full rounded-full bg-green-700" style={{ width: `${confirmationRate}%` }} />
                                </div>
                                <p className="mt-2 text-sm text-slate-600">{confirmedBookings.length} of {bookings.length} reservations confirmed</p>
                            </div>
                        </section>

                        {/* Owner venues */}

                        <h2 className="mt-8 text-xl font-bold">
                            Venue overview
                        </h2>

                        {venues.length === 0 ? (

                            <div className="mt-4 rounded-xl bg-white p-8 text-center text-slate-500">
                                You haven't added any venues yet.
                            </div>

                        ) : (

                            <div className="mt-4 grid gap-4 md:grid-cols-3">

                                {venues.map((venue) => (

                                    <div
                                        key={venue.id}
                                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                                    >

                                        <div className="flex h-40 items-center justify-center bg-green-100">

                                            {venue.imageUrl ? (

                                                <img
                                                    src={venue.imageUrl}
                                                    alt={venue.name}
                                                    className="h-full w-full object-cover"
                                                />

                                            ) : (

                                                <Trophy
                                                    size={40}
                                                    className="text-green-700"
                                                />

                                            )}

                                        </div>

                                        <div className="p-4">

                                            <div className="flex items-center justify-between gap-2">

                                                <h3 className="font-bold">
                                                    {venue.name}
                                                </h3>

                                                <span className={`rounded-full px-2 py-1 text-xs ${venue.active
                                                    ? "bg-green-100 text-green-800"
                                                    : "bg-red-100 text-red-800"
                                                    }`}>
                                                    {venue.active ? "Active" : "Inactive"}
                                                </span>

                                            </div>

                                            <p className="mt-2 text-sm text-slate-500">
                                                {venue.city}
                                            </p>

                                            <p className="mt-3 font-semibold text-green-800">
                                                ₹{venue.pricePerHour}/hr
                                            </p>

                                        </div>

                                    </div>

                                ))}

                            </div>

                        )}

                        {/* Recent bookings */}

                        <h2 className="mt-8 text-xl font-bold">
                            Recent Bookings
                        </h2>

                        <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">

                            {recentBookings.length === 0 ? (

                                <p className="p-8 text-center text-slate-500">
                                    No bookings received yet.
                                </p>

                            ) : (

                                <table className="w-full whitespace-nowrap text-left text-sm">

                                    <thead className="bg-slate-100">

                                        <tr>
                                            {[
                                                "ID",
                                                "Player",
                                                "Venue",
                                                "Date",
                                                "Time",
                                                "Amount",
                                                "Status",
                                            ].map((heading) => (

                                                <th key={heading} className="p-4">
                                                    {heading}
                                                </th>

                                            ))}
                                        </tr>

                                    </thead>

                                    <tbody>

                                        {recentBookings.map((booking) => (

                                            <tr
                                                key={booking.id}
                                                className="border-t border-slate-100"
                                            >

                                                <td className="p-4">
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

                                                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${statusColors[booking.status] ||
                                                        "bg-slate-100"
                                                        }`}>

                                                        {booking.status?.replaceAll("_", " ") || "Unknown"}

                                                    </span>

                                                </td>

                                            </tr>

                                        ))}

                                    </tbody>

                                </table>

                            )}

                        </div>

                    </>

                )}

            </main>

            <Footer />

        </div>
    );
}