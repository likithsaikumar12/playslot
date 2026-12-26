import { useEffect, useState } from "react";
import {
    Users,
    UserCheck,
    UserX,
    Building2,
    CalendarDays,
    IndianRupee,
    ShieldCheck,
    Clock,
    RefreshCw,
} from "lucide-react";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Loader from "../../components/Loader";

import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/error";

import {
    getAllUsers,
    getAllBookings,
    getAllPayments,
    getPendingOwners,
} from "../../api/adminApi";

export default function AdminDashboard() {
    const { user } = useAuth();

    const [users, setUsers] = useState([]);
    const [bookings, setBookings] = useState([]);
    const [payments, setPayments] = useState([]);
    const [pendingOwners, setPendingOwners] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    async function loadDashboard() {
        setLoading(true);
        setError("");

        try {
            const [
                userData,
                bookingData,
                paymentData,
                pendingData,
            ] = await Promise.all([
                getAllUsers(),
                getAllBookings(),
                getAllPayments(),
                getPendingOwners(),
            ]);

            setUsers(userData);
            setBookings(bookingData);
            setPayments(paymentData);
            setPendingOwners(pendingData);

        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadDashboard();
    }, []);

    const players = users.filter(
        (u) => u.role === "PLAYER"
    );

    const owners = users.filter(
        (u) => u.role === "OWNER"
    );

    const approvedOwners = owners.filter(
        (u) => u.approved && u.enabled
    );

    const blockedUsers = users.filter(
        (u) => !u.enabled
    );

    const confirmedBookings = bookings.filter(
        (b) => b.status === "CONFIRMED"
    );

    const successfulPayments = payments.filter(
        (p) => p.status === "SUCCESS"
    );

    const totalPayments = successfulPayments.reduce(
        (sum, payment) => sum + (Number(payment.amount) || 0),
        0
    );

    const stats = [
        {
            title: "Total Users",
            value: users.length,
            icon: Users,
            color: "bg-blue-100 text-blue-800",
        },
        {
            title: "Total Players",
            value: players.length,
            icon: UserCheck,
            color: "bg-green-100 text-green-800",
        },
        {
            title: "Total Owners",
            value: owners.length,
            icon: Building2,
            color: "bg-purple-100 text-purple-800",
        },
        {
            title: "Pending Approvals",
            value: pendingOwners.length,
            icon: Clock,
            color: "bg-yellow-100 text-yellow-800",
        },
        {
            title: "Approved Active Owners",
            value: approvedOwners.length,
            icon: ShieldCheck,
            color: "bg-green-100 text-green-800",
        },
        {
            title: "Blocked Users",
            value: blockedUsers.length,
            icon: UserX,
            color: "bg-red-100 text-red-800",
        },
        {
            title: "Total Bookings",
            value: bookings.length,
            icon: CalendarDays,
            color: "bg-blue-100 text-blue-800",
        },
        {
            title: "Successful Mock Payment Value",
            value: `₹${totalPayments.toLocaleString("en-IN")}`,
            icon: IndianRupee,
            color: "bg-green-100 text-green-800",
        },
    ];

    const confirmationRate = bookings.length ? Math.round(confirmedBookings.length / bookings.length * 100) : 0;
    const paymentRate = payments.length ? Math.round(successfulPayments.length / payments.length * 100) : 0;

    const recentBookings = [...bookings]
        .sort((a, b) => b.id - a.id)
        .slice(0, 5);

    return (
        <div className="min-h-screen flex flex-col bg-[#f5f8f6] text-slate-900">

            <Navbar />

            <main className="max-w-7xl mx-auto w-full flex-1 px-4 py-8 sm:px-6">

                {/* Header */}

                <div className="bg-gradient-to-br from-[#103b2b] to-[#17684b] text-white rounded-3xl p-6 md:p-9 mb-6">

                    <div className="flex items-center gap-2 text-green-300">
                        <ShieldCheck size={22} />
                        <span className="text-sm font-semibold">
                            Admin dashboard
                        </span>
                    </div>

                    <h1 className="text-3xl font-bold mt-4">
                        Welcome, {user?.fullName || "Admin"}
                    </h1>

                    <p className="text-slate-300 mt-2">
                        Platform activity, owner verification and mock payment performance at a glance.
                    </p>

                    <button
                        onClick={loadDashboard}
                        disabled={loading}
                        className="flex items-center gap-2 mt-5 bg-white/10 px-4 py-2 rounded-lg disabled:opacity-50"
                    >
                        <RefreshCw size={16} />
                        Refresh Dashboard
                    </button>

                </div>

                {loading ? (
                    <Loader />
                ) : error ? (
                    <div className="bg-white border rounded-xl p-8 text-center">

                        <p className="text-red-700">{error}</p>

                        <button
                            onClick={loadDashboard}
                            className="bg-slate-900 text-white px-5 py-2 rounded-lg mt-4"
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
                                        className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm sm:p-5"
                                    >

                                        <div className={`inline-flex p-3 rounded-xl ${item.color}`}>
                                            <Icon size={23} />
                                        </div>

                                        <p className="text-sm text-slate-500 mt-4">
                                            {item.title}
                                        </p>

                                        <h2 className="text-2xl font-bold mt-2 break-words text-slate-900">
                                            {item.value}
                                        </h2>

                                    </div>
                                );
                            })}

                        </div>

                        {/* Pending Owner Notice */}

                        {pendingOwners.length > 0 && (
                            <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-5 mb-8">

                                <h3 className="font-bold text-yellow-900">
                                    Owner Verification Required
                                </h3>

                                <p className="text-yellow-800 mt-2">
                                    {pendingOwners.length} owner(s) waiting for approval.
                                </p>

                            </div>
                        )}

                        <section className="grid gap-4 sm:grid-cols-2 mb-8" aria-label="Platform performance">
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                <h2 className="font-bold text-lg">Booking confirmation rate</h2>
                                <p className="mt-3 text-3xl font-bold text-green-950">{bookings.length ? `${confirmationRate}%` : "—"}</p>
                                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                                    <div className="h-full rounded-full bg-green-700" style={{ width: `${confirmationRate}%` }} />
                                </div>
                                <p className="mt-2 text-sm text-slate-600">{confirmedBookings.length} of {bookings.length} bookings confirmed</p>
                            </div>
                            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                                <h2 className="font-bold text-lg">Mock payment success rate</h2>
                                <p className="mt-3 text-3xl font-bold text-green-950">{payments.length ? `${paymentRate}%` : "—"}</p>
                                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
                                    <div className="h-full rounded-full bg-green-700" style={{ width: `${paymentRate}%` }} />
                                </div>
                                <p className="mt-2 text-sm text-slate-600">{successfulPayments.length} of {payments.length} mock payments successful</p>
                            </div>
                        </section>

                        {/* Pending Owners */}

                        <h2 className="text-2xl font-bold mb-5">
                            Pending Owner Requests
                        </h2>

                        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden mb-10">

                            {pendingOwners.length === 0 ? (
                                <p className="p-8 text-center text-slate-500">
                                    No pending owner requests.
                                </p>
                            ) : (
                                <div className="overflow-x-auto">

                                    <table className="w-full text-left whitespace-nowrap">

                                        <thead className="bg-slate-100">
                                            <tr>
                                                <th className="p-4">ID</th>
                                                <th className="p-4">Name</th>
                                                <th className="p-4">Email</th>
                                                <th className="p-4">Status</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {pendingOwners.slice(0, 5).map((owner) => (
                                                <tr
                                                    key={owner.id}
                                                    className="border-t border-slate-200"
                                                >
                                                    <td className="p-4">#{owner.id}</td>

                                                    <td className="p-4 font-semibold">
                                                        {owner.fullName}
                                                    </td>

                                                    <td className="p-4">
                                                        {owner.email}
                                                    </td>

                                                    <td className="p-4 text-yellow-700">
                                                        Pending Approval
                                                    </td>
                                                </tr>
                                            ))}

                                        </tbody>

                                    </table>

                                </div>
                            )}

                        </div>

                        {/* Recent Bookings */}

                        <div className="flex flex-wrap justify-between items-center gap-3 mb-5">

                            <h2 className="text-2xl font-bold">
                                Recent Bookings
                            </h2>

                            <span className="text-sm text-green-800">
                                {confirmedBookings.length} confirmed bookings
                            </span>

                        </div>

                        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">

                            {recentBookings.length === 0 ? (
                                <p className="p-8 text-center text-slate-500">
                                    No bookings available.
                                </p>
                            ) : (
                                <div className="overflow-x-auto">

                                    <table className="w-full text-left whitespace-nowrap">

                                        <thead className="bg-slate-100">
                                            <tr>
                                                <th className="p-4">ID</th>
                                                <th className="p-4">Player</th>
                                                <th className="p-4">Venue</th>
                                                <th className="p-4">Date</th>
                                                <th className="p-4">Amount</th>
                                                <th className="p-4">Status</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {recentBookings.map((booking) => (
                                                <tr
                                                    key={booking.id}
                                                    className="border-t border-slate-200"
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
                                                        ₹{booking.totalAmount}
                                                    </td>

                                                    <td className="p-4">
                                                        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${booking.status === "CONFIRMED" ? "bg-green-100 text-green-800" : booking.status === "PENDING_PAYMENT" ? "bg-amber-100 text-amber-800" : booking.status === "CANCELLED" ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-700"}`}>
                                                            {booking.status?.replaceAll("_", " ") || "Unknown"}
                                                        </span>
                                                    </td>

                                                </tr>
                                            ))}

                                        </tbody>

                                    </table>

                                </div>
                            )}

                        </div>

                    </>
                )}

            </main>

            <Footer />

        </div>
    );
}