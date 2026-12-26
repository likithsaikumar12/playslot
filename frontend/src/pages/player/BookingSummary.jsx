import {
  useEffect,
  useState,
  useCallback,
} from "react";

import {
  useParams,
  Link,
} from "react-router-dom";

import {
  CalendarDays,
  Clock,
  MapPin,
  CreditCard,
  Smartphone,
  Wallet,
  Landmark,
  CheckCircle,
  ShieldCheck,
  XCircle,
} from "lucide-react";

import toast from "react-hot-toast";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Loader from "../../components/Loader";

import ReservationTimer, {
  getRemainingSeconds,
} from "../../components/ReservationTimer";

import {
  getMyBookings,
  cancelBooking,
} from "../../api/bookingApi";

import {
  makePayment,
} from "../../api/paymentApi";

import {
  getErrorMessage,
} from "../../utils/error";

const paymentMethods = [
  {
    value: "UPI",
    label: "UPI",
    icon: Smartphone,
  },
  {
    value: "CREDIT_CARD",
    label: "Credit Card",
    icon: CreditCard,
  },
  {
    value: "DEBIT_CARD",
    label: "Debit Card",
    icon: CreditCard,
  },
  {
    value: "NET_BANKING",
    label: "Net Banking",
    icon: Landmark,
  },
  {
    value: "WALLET",
    label: "Wallet",
    icon: Wallet,
  },
];

const statusColors = {
  PENDING_PAYMENT: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
  EXPIRED: "bg-slate-200 text-slate-700",
};

export default function BookingSummary() {
  const { bookingId } = useParams();

  const [booking, setBooking] = useState(null);

  const [paymentMethod, setPaymentMethod] =
    useState("UPI");

  const [loading, setLoading] = useState(true);

  const [processing, setProcessing] =
    useState(false);

  const [expired, setExpired] = useState(false);

  const [error, setError] = useState("");

  const [payment, setPayment] = useState(null);

  const handleExpiry = useCallback(() => {
    setExpired(true);
  }, []);

  // Load booking details

  const loadBooking = useCallback(async () => {
    const bookings = await getMyBookings();

    const selected = bookings.find(
      (item) =>
        String(item.id) === String(bookingId)
    );

    if (!selected) {
      throw new Error("Booking not found");
    }

    setBooking(selected);

    setExpired(
      selected.status === "EXPIRED" ||
      (
        selected.status === "PENDING_PAYMENT" &&
        getRemainingSeconds(selected) === 0
      )
    );

    return selected;

  }, [bookingId]);

  useEffect(() => {
    setLoading(true);
    setError("");
    setPayment(null);

    loadBooking()
      .catch((err) => {
        setError(
          err.message === "Booking not found"
            ? err.message
            : getErrorMessage(err)
        );
      })
      .finally(() => setLoading(false));

  }, [loadBooking]);

  // Process mock payment

  async function handlePayment(
    simulateSuccess = true
  ) {
    if (
      processing ||
      !booking ||
      expired ||
      booking.status !== "PENDING_PAYMENT"
    ) {
      return;
    }

    if (getRemainingSeconds(booking) === 0) {
      setExpired(true);

      toast.error("Reservation expired");

      return;
    }

    setProcessing(true);

    try {
      const result = await makePayment({

        bookingId: booking.id,

        paymentMethod,

        simulateSuccess,

      });

      setPayment(result);

      setBooking((previous) => ({
        ...previous,
        status: result.bookingStatus,
      }));

      if (result.status === "SUCCESS") {

        toast.success(
          "Payment successful! Booking confirmed."
        );

      } else {

        toast.error(
          "Payment failed. Reservation released."
        );

      }

    } catch (err) {

      toast.error(getErrorMessage(err));

      try {
        await loadBooking();
      } catch {
        toast.error(
          "Unable to refresh booking status"
        );
      }

    } finally {

      setProcessing(false);

    }
  }

  // Cancel reservation or confirmed booking

  async function handleCancel() {
    if (processing || !booking) return;

    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    setProcessing(true);

    try {

      await cancelBooking(booking.id);

      setBooking((previous) => ({
        ...previous,
        status: "CANCELLED",
      }));

      setPayment(null);

      toast.success("Booking cancelled");

    } catch (err) {

      toast.error(getErrorMessage(err));

      try {
        await loadBooking();
      } catch {
        toast.error(
          "Unable to refresh booking status"
        );
      }

    } finally {

      setProcessing(false);

    }
  }

  const isPending =
    booking?.status === "PENDING_PAYMENT";

  const isConfirmed =
    booking?.status === "CONFIRMED";

  const canPay = isPending && !expired;

  const displayStatus =
    isPending && expired
      ? "EXPIRED"
      : booking?.status;

  return (
    <div className="min-h-screen bg-slate-50">

      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-10">

        <h1 className="text-3xl font-bold text-slate-900">
          Booking Summary
        </h1>

        <p className="mt-2 text-slate-500">
          Review and manage your reservation.
        </p>

        {loading ? (

          <Loader />

        ) : error || !booking ? (

          <div className="mt-6 rounded-xl bg-red-50 p-5 text-red-700">
            {error || "Booking not found"}
          </div>

        ) : (

          <div className="mt-8 grid gap-6 lg:grid-cols-2">

            {/* Booking information */}

            <section className="rounded-2xl border border-slate-200 bg-white p-6">

              <div className="flex items-center justify-between">

                <h2 className="text-lg font-bold">
                  Booking Details
                </h2>

                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    statusColors[displayStatus] ||
                    "bg-slate-100"
                  }`}
                >
                  {displayStatus?.replaceAll("_", " ")}
                </span>

              </div>

              <p className="mt-4 text-sm text-slate-500">
                Booking ID: #{booking.id}
              </p>

              <h3 className="mt-3 text-2xl font-bold">
                {booking.venueName}
              </h3>

              <div className="mt-6 space-y-4">

                <div className="flex items-center gap-3">
                  <MapPin size={20} />
                  {booking.venueName}
                </div>

                <div className="flex items-center gap-3">
                  <CalendarDays size={20} />
                  {booking.date}
                </div>

                <div className="flex items-center gap-3">
                  <Clock size={20} />
                  {booking.startTime?.slice(0, 5)}
                  {" - "}
                  {booking.endTime?.slice(0, 5)}
                </div>

              </div>

              <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-5">

                <span className="font-medium">
                  Total Amount
                </span>

                <span className="text-3xl font-bold text-green-800">
                  ₹{Number(
                    booking.totalAmount
                  ).toLocaleString("en-IN")}
                </span>

              </div>

              {(canPay || isConfirmed) && (

                <button
                  type="button"
                  disabled={processing}
                  onClick={handleCancel}
                  className="mt-6 w-full rounded-xl border border-red-200 py-3 font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                >
                  Cancel Booking
                </button>

              )}

            </section>

            {/* Payment section */}

            <section className="space-y-4">

              {isPending && (

                <ReservationTimer
                  booking={booking}
                  onExpire={handleExpiry}
                />

              )}

              {canPay && (

                <div className="rounded-2xl border border-slate-200 bg-white p-6">

                  <h2 className="text-xl font-bold">
                    Payment Method
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Choose your preferred payment method.
                  </p>

                  <div className="mt-5 space-y-3">

                    {paymentMethods.map((method) => {

                      const Icon = method.icon;

                      return (

                        <label
                          key={method.value}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${
                            paymentMethod === method.value
                              ? "border-green-600 bg-green-50"
                              : "border-slate-200"
                          }`}
                        >

                          <Icon size={22} />

                          <span className="flex-1 font-medium">
                            {method.label}
                          </span>

                          <input
                            type="radio"
                            name="paymentMethod"
                            value={method.value}
                            checked={
                              paymentMethod === method.value
                            }
                            disabled={processing}
                            onChange={() =>
                              setPaymentMethod(method.value)
                            }
                            className="accent-green-700"
                          />

                        </label>

                      );
                    })}

                  </div>

                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handlePayment(true)}
                    className="mt-6 w-full rounded-xl bg-green-800 py-4 font-semibold text-white hover:bg-green-900 disabled:opacity-50"
                  >

                    {processing
                      ? "Processing..."
                      : `Simulate Payment ₹${booking.totalAmount}`}

                  </button>

                  <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">

                    <ShieldCheck size={16} />

                    Mock payment — no real money charged

                  </div>

                </div>

              )}

              {isConfirmed && (

                <div className="rounded-2xl border border-green-200 bg-green-50 p-8 text-center">

                  <CheckCircle
                    size={56}
                    className="mx-auto text-green-700"
                  />

                  <h2 className="mt-4 text-2xl font-bold text-green-800">
                    Booking Confirmed!
                  </h2>

                  <p className="mt-2 text-green-700">
                    Your playing time has been successfully booked.
                  </p>

                  {payment && (

                    <p className="mt-4 break-all text-xs text-slate-600">
                      Transaction ID: {payment.transactionId}
                    </p>

                  )}

                </div>

              )}

              {(
                displayStatus === "CANCELLED" ||
                displayStatus === "EXPIRED"
              ) && (

                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">

                  <XCircle
                    size={48}
                    className="mx-auto text-red-500"
                  />

                  <h2 className="mt-4 text-xl font-bold">
                    {displayStatus === "EXPIRED"
                      ? "Reservation Expired"
                      : "Booking Cancelled"}
                  </h2>

                  <p className="mt-2 text-sm text-slate-500">
                    You can reserve another available time.
                  </p>

                  <Link
                    to="/venues"
                    className="mt-5 inline-block rounded-xl bg-green-800 px-6 py-3 font-medium text-white"
                  >
                    Explore Venues
                  </Link>

                </div>

              )}

              <Link
                to="/player/dashboard"
                className="block rounded-xl border border-slate-300 bg-white py-3 text-center font-medium"
              >
                Go to Dashboard
              </Link>

            </section>

          </div>

        )}

      </main>

      <Footer />

    </div>
  );
}