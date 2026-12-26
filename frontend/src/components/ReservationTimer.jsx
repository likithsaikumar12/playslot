import { useEffect, useState } from "react";
import { Clock } from "lucide-react";

function parseIndiaTime(value) {
  if (!value) return NaN;

  const hasTimezone =
    /Z$|[+-]\d{2}:\d{2}$/.test(value);

  return new Date(
    hasTimezone ? value : `${value}+05:30`
  ).getTime();
}

export function getRemainingSeconds(booking) {
  const bookedAt = parseIndiaTime(
    booking.bookedAt
  );

  const slotStart = parseIndiaTime(
    `${booking.date}T${booking.startTime}`
  );

  const expiry = Math.min(
    bookedAt + 10 * 60 * 1000,
    slotStart
  );

  if (!Number.isFinite(expiry)) return 0;

  return Math.max(
    0,
    Math.ceil((expiry - Date.now()) / 1000)
  );
}

export default function ReservationTimer({
  booking,
  onExpire,
}) {
  const [remaining, setRemaining] = useState(
    () => getRemainingSeconds(booking)
  );

  useEffect(() => {
    function updateTimer() {
      setRemaining(
        getRemainingSeconds(booking)
      );
    }

    updateTimer();

    const interval = setInterval(
      updateTimer,
      1000
    );

    return () => clearInterval(interval);

  }, [booking]);

  useEffect(() => {
    if (remaining === 0) {
      onExpire?.();
    }
  }, [remaining, onExpire]);

  const minutes = Math.floor(remaining / 60);

  const seconds = remaining % 60;

  const formattedTime =
    `${String(minutes).padStart(2, "0")}:` +
    `${String(seconds).padStart(2, "0")}`;

  return (
    <div
      className={`rounded-xl border p-4 ${
        remaining <= 60
          ? "border-red-200 bg-red-50 text-red-700"
          : "border-amber-200 bg-amber-50 text-amber-800"
      }`}
    >

      <div className="flex items-center justify-between">

        <div className="flex items-center gap-2">

          <Clock size={20} />

          <span className="font-medium">
            {remaining > 0
              ? "Complete payment within"
              : "Reservation expired"}
          </span>

        </div>

        <span className="text-2xl font-bold tabular-nums">
          {formattedTime}
        </span>

      </div>

      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white">

        <div
          className={`h-full rounded-full ${
            remaining <= 60
              ? "bg-red-500"
              : "bg-amber-500"
          }`}
          style={{
            width: `${Math.min(
              100,
              (remaining / 600) * 100
            )}%`,
          }}
        />

      </div>

      <p className="mt-2 text-xs">
        Your selected time is temporarily reserved.
      </p>

    </div>
  );
}