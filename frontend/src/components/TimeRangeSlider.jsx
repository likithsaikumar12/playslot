import { useRef } from "react";

import {
  timeToMinutes,
  formatTime,
  formatDuration,
  calculateBookingPrice,
} from "../utils/bookingPrice";

const statusColors = {
  AVAILABLE: "#bbf7d0",
  BOOKED: "#ef4444",
  RESERVED: "#f59e0b",
  BLOCKED: "#64748b",
  PAST: "#e2e8f0",
  CLOSED: "#64748b",
};

export default function TimeRangeSlider({
  availability,
  start,
  end,
  onChange,
}) {
  const trackRef = useRef(null);
  const dragRef = useRef(null);

  const min = timeToMinutes(
    availability.openingTime
  );

  const max = timeToMinutes(
    availability.closingTime
  );

  const range = max - min;

  const step = availability.intervalMinutes || 15;

  const minimum =
    availability.minimumBookingMinutes || 30;

  const percentage = (value) =>
    ((value - min) / range) * 100;

  const pricing = calculateBookingPrice(
    availability.segments,
    start,
    end
  );

  function updateHandle(handle, value) {
    if (handle === "start") {
      onChange(
        Math.max(min, Math.min(value, end - minimum)),
        end
      );
    } else {
      onChange(
        start,
        Math.min(max, Math.max(value, start + minimum))
      );
    }
  }

  function updateFromPointer(event, handle) {
    const rect =
      trackRef.current.getBoundingClientRect();

    const ratio = Math.max(
      0,
      Math.min(
        1,
        (event.clientX - rect.left) / rect.width
      )
    );

    const raw = min + ratio * range;

    const value =
      min + Math.round((raw - min) / step) * step;

    updateHandle(handle, value);
  }

  function handlePointerDown(event, handle) {
    event.preventDefault();

    dragRef.current = handle;

    event.currentTarget.setPointerCapture(
      event.pointerId
    );
  }

  function handlePointerMove(event) {
    if (!dragRef.current) return;

    updateFromPointer(event, dragRef.current);
  }

  function stopDragging() {
    dragRef.current = null;
  }

  function handleKeyboard(event, handle) {
    const current =
      handle === "start" ? start : end;

    if (
      event.key === "ArrowRight" ||
      event.key === "ArrowUp"
    ) {
      event.preventDefault();
      updateHandle(handle, current + step);
    }

    if (
      event.key === "ArrowLeft" ||
      event.key === "ArrowDown"
    ) {
      event.preventDefault();
      updateHandle(handle, current - step);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">

      <h3 className="text-lg font-bold text-slate-900">
        Choose your playing time
      </h3>

      <p className="mt-1 text-sm text-slate-500">
        Drag both handles to select your time range.
      </p>

      {/* Selected timings */}

      <div className="my-6 grid grid-cols-2 gap-3">

        <div className="rounded-xl bg-green-50 p-4">
          <p className="text-xs text-green-700">
            START TIME
          </p>

          <p className="mt-1 text-xl font-bold">
            {formatTime(start)}
          </p>
        </div>

        <div className="rounded-xl bg-green-50 p-4">
          <p className="text-xs text-green-700">
            END TIME
          </p>

          <p className="mt-1 text-xl font-bold">
            {formatTime(end)}
          </p>
        </div>

      </div>

      {/* Timeline */}

      <div className="px-3 py-4">

        <div
          ref={trackRef}
          className="relative h-5 rounded-full bg-slate-200"
          style={{ touchAction: "none" }}
        >

          {availability.segments.map((segment, index) => {

            const left = percentage(
              timeToMinutes(segment.startTime)
            );

            const width =
              percentage(
                timeToMinutes(segment.endTime)
              ) - left;

            return (
              <div
                key={index}
                title={`${segment.status} - ₹${segment.hourlyRate}/hr`}
                className="absolute top-0 h-full rounded-sm"
                style={{
                  left: `${left}%`,
                  width: `${width}%`,
                  background:
                    statusColors[segment.status] ||
                    "#e2e8f0",
                }}
              />
            );
          })}

          {/* Selected range */}

          <div
            className="pointer-events-none absolute top-0 h-full rounded-sm border-2"
            style={{
              left: `${percentage(start)}%`,
              width: `${percentage(end) - percentage(start)}%`,
              background: pricing.valid
                ? "rgba(21, 128, 61, 0.55)"
                : "rgba(220, 38, 38, 0.35)",
              borderColor: pricing.valid
                ? "#166534"
                : "#dc2626",
            }}
          />

          {/* Draggable handles */}

          {["start", "end"].map((handle) => (

            <button
              key={handle}
              type="button"
              role="slider"
              aria-label={`${handle} time`}
              aria-valuemin={
                handle === "start"
                  ? min
                  : start + minimum
              }
              aria-valuemax={
                handle === "start"
                  ? end - minimum
                  : max
              }
              aria-valuenow={
                handle === "start" ? start : end
              }
              aria-valuetext={formatTime(
                handle === "start" ? start : end
              )}
              onPointerDown={(event) =>
                handlePointerDown(event, handle)
              }
              onPointerMove={handlePointerMove}
              onPointerUp={stopDragging}
              onPointerCancel={stopDragging}
              onLostPointerCapture={stopDragging}
              onKeyDown={(event) =>
                handleKeyboard(event, handle)
              }
              className="absolute top-1/2 z-10 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 cursor-grab items-center justify-center rounded-full border-4 border-white bg-green-800 shadow-lg active:cursor-grabbing"
              style={{
                left: `${percentage(
                  handle === "start" ? start : end
                )}%`,
                touchAction: "none",
              }}
            >
              <span className="text-xs text-white">
                ||
              </span>
            </button>

          ))}

        </div>

        <div className="mt-5 flex justify-between text-xs text-slate-500">

          <span>{formatTime(min)}</span>

          <span>
            {formatTime(Math.round((min + max) / 2))}
          </span>

          <span>{formatTime(max)}</span>

        </div>

      </div>

      {/* Status legend */}

      <div className="mt-3 flex flex-wrap gap-3 text-xs">

        {Object.entries(statusColors)
          .filter(([status]) => status !== "CLOSED")
          .map(([status, color]) => (

            <div
              key={status}
              className="flex items-center gap-1.5"
            >
              <span
                className="h-3 w-3 rounded-full"
                style={{ background: color }}
              />

              {status.charAt(0) +
                status.slice(1).toLowerCase()}

            </div>

          ))}

      </div>

      {/* Duration and pricing */}

      <div className="mt-6 rounded-xl bg-slate-50 p-4">

        <div className="flex justify-between">

          <span className="text-slate-500">
            Duration
          </span>

          <span className="font-semibold">
            {formatDuration(end - start)}
          </span>

        </div>

        <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">

          <span className="font-medium">
            Estimated total
          </span>

          <span className="text-2xl font-bold text-green-800">

            {pricing.valid
              ? `₹${pricing.total.toLocaleString("en-IN")}`
              : "—"}

          </span>

        </div>

        {!pricing.valid && (
          <p className="mt-3 text-sm text-red-600">
            {pricing.message}
          </p>
        )}

      </div>

    </div>
  );
}