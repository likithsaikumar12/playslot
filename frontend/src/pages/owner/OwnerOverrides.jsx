import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  CalendarX,
  Clock,
  Ban,
  IndianRupee,
  Plus,
  Trash2,
  CalendarDays,
} from "lucide-react";
import toast from "react-hot-toast";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Loader from "../../components/Loader";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/error";

import {
  getOwnerVenues,
  getScheduleOverrides,
  createScheduleOverride,
  deleteScheduleOverride,
} from "../../api/ownerApi";

const types = [
  {
    value: "CLOSED",
    title: "Full-day Closure",
    description: "Close venue for an entire day",
    icon: CalendarX,
  },
  {
    value: "BLOCKED",
    title: "Block Hours",
    description: "Maintenance or private event",
    icon: Ban,
  },
  {
    value: "CUSTOM_HOURS",
    title: "Custom Timings",
    description: "Change opening and closing hours",
    icon: Clock,
  },
  {
    value: "CUSTOM_PRICE",
    title: "Special Pricing",
    description: "Peak-hour or special-day rates",
    icon: IndianRupee,
  },
];

function getDate(offset = 0) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const parts = Object.fromEntries(
    today.map((part) => [part.type, part.value])
  );

  const date = new Date(
    `${parts.year}-${parts.month}-${parts.day}T00:00:00Z`
  );

  date.setUTCDate(date.getUTCDate() + offset);

  return date.toISOString().slice(0, 10);
}

function initialForm() {
  return {
    overrideType: "CLOSED",
    date: getDate(),
    startTime: "12:00",
    endTime: "14:00",
    hourlyRate: "",
    reason: "",
  };
}

const colors = {
  CLOSED: "bg-red-100 text-red-800",
  BLOCKED: "bg-orange-100 text-orange-800",
  CUSTOM_HOURS: "bg-blue-100 text-blue-800",
  CUSTOM_PRICE: "bg-green-100 text-green-800",
};

export default function OwnerOverrides() {
  const { user } = useAuth();

  const [venues, setVenues] = useState([]);
  const [venueId, setVenueId] = useState("");
  const [overrides, setOverrides] = useState([]);
  const [form, setForm] = useState(initialForm);

  const [from, setFrom] = useState(getDate());
  const [to, setTo] = useState(getDate(30));

  const [loading, setLoading] = useState(true);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [refresh, setRefresh] = useState(0);

  const allowed = user?.approved && user?.enabled;
  const busy = saving || deletingId !== null;

  // Load owner's venues

  useEffect(() => {
    let active = true;

    if (!allowed) {
      setLoading(false);
      return;
    }

    async function loadVenues() {
      try {
        const data = await getOwnerVenues();

        if (!active) return;

        setVenues(data);

        if (data.length > 0) {
          setVenueId(String(data[0].id));
        }
      } catch (error) {
        if (active) {
          toast.error(getErrorMessage(error));
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadVenues();

    return () => {
      active = false;
    };
  }, [allowed]);

  // Load overrides for selected venue and date range

  useEffect(() => {
    if (!allowed || !venueId) return;

    let active = true;

    setOverrides([]);
    setListError("");

    if (!from || !to || from > to) {
      setListError("Select a valid date range");
      setListLoading(false);
      return;
    }

    async function loadOverrides() {
      setListLoading(true);

      try {
        const data = await getScheduleOverrides(
          venueId,
          from,
          to
        );

        if (active) setOverrides(data);
      } catch (error) {
        if (active) {
          setListError(getErrorMessage(error));
        }
      } finally {
        if (active) setListLoading(false);
      }
    }

    loadOverrides();

    return () => {
      active = false;
    };
  }, [venueId, from, to, refresh, allowed]);

  function changeField(field, value) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function validate() {
    if (!venueId) {
      throw new Error("Select a venue");
    }

    if (!form.date || form.date < getDate()) {
      throw new Error("Select today or a future date");
    }

    if (form.overrideType !== "CLOSED") {
      if (
        !form.startTime ||
        !form.endTime ||
        form.startTime >= form.endTime
      ) {
        throw new Error("Select valid start and end times");
      }

      const startMinutes = Number(
        form.startTime.split(":")[1]
      );

      const endMinutes = Number(
        form.endTime.split(":")[1]
      );

      if (
        startMinutes % 15 !== 0 ||
        endMinutes % 15 !== 0
      ) {
        throw new Error(
          "Timings must follow 15-minute intervals"
        );
      }
    }

    if (form.overrideType === "CUSTOM_PRICE") {
      const rate = Number(form.hourlyRate);

      if (!Number.isFinite(rate) || rate <= 0) {
        throw new Error("Enter a valid hourly rate");
      }
    }
  }

  // Create special schedule

  async function handleSubmit(e) {
    e.preventDefault();

    try {
      validate();
    } catch (error) {
      toast.error(error.message);
      return;
    }

    const closed = form.overrideType === "CLOSED";

    const payload = {
      date: form.date,
      overrideType: form.overrideType,

      startTime: closed
        ? null
        : `${form.startTime}:00`,

      endTime: closed
        ? null
        : `${form.endTime}:00`,

      hourlyRate:
        form.overrideType === "CUSTOM_PRICE"
          ? Number(form.hourlyRate)
          : null,

      reason: form.reason.trim() || null,
    };

    setSaving(true);

    try {
      await createScheduleOverride(
        venueId,
        payload
      );

      toast.success("Special schedule created");

      if (form.date < from) setFrom(form.date);
      if (form.date > to) setTo(form.date);

      setForm(initialForm());
      setRefresh((value) => value + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  // Remove special schedule

  async function removeOverride(id) {
    if (
      !window.confirm(
        "Remove this special schedule?"
      )
    ) {
      return;
    }

    setDeletingId(id);

    try {
      await deleteScheduleOverride(
        venueId,
        id
      );

      toast.success("Special schedule removed");

      setRefresh((value) => value + 1);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  }

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-green-700";

  return (
    <div className="min-h-screen bg-stone-50">

      <Navbar />

      <main className="max-w-6xl mx-auto px-5 py-10 min-h-[75vh]">

        <Link
          to="/owner/schedule"
          className="inline-flex items-center gap-2 text-gray-600 mb-6"
        >
          <ArrowLeft size={18} />
          Back to Timetable
        </Link>

        <div className="bg-green-950 text-white rounded-2xl p-8 mb-8">

          <CalendarDays size={32} />

          <h1 className="text-3xl font-bold mt-4">
            Special Schedules
          </h1>

          <p className="text-green-200 mt-2">
            Manage holidays, maintenance hours,
            custom timings and special prices.
          </p>

        </div>

        {!allowed ? (
          <div className="bg-white border rounded-xl p-8 text-center">
            Your account must be active and approved.
          </div>
        ) : loading ? (
          <Loader />
        ) : venues.length === 0 ? (
          <div className="bg-white border rounded-xl p-8 text-center">

            <h2 className="font-bold text-xl">
              No venues available
            </h2>

            <Link
              to="/owner/venues"
              className="text-green-700 inline-block mt-3"
            >
              Add a venue first
            </Link>

          </div>
        ) : (
          <>

            {/* Venue Selection */}

            <div className="bg-white border rounded-xl p-5 mb-6">

              <label className="block font-semibold mb-3">
                Select Venue
              </label>

              <select
                value={venueId}
                disabled={busy}
                onChange={(e) => {
                  setOverrides([]);
                  setForm(initialForm());
                  setVenueId(e.target.value);
                }}
                className={inputClass}
              >
                {venues.map((venue) => (
                  <option
                    key={venue.id}
                    value={venue.id}
                  >
                    {venue.name} - {venue.city}
                  </option>
                ))}
              </select>

            </div>

            {/* Create Override */}

            <form
              onSubmit={handleSubmit}
              className="bg-white border rounded-2xl p-6 mb-8"
            >

              <h2 className="text-xl font-bold mb-5">
                Create Special Schedule
              </h2>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">

                {types.map((type) => {
                  const Icon = type.icon;

                  return (
                    <button
                      key={type.value}
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        changeField(
                          "overrideType",
                          type.value
                        )
                      }
                      className={`text-left border rounded-xl p-4 ${
                        form.overrideType === type.value
                          ? "border-green-700 bg-green-50 ring-1 ring-green-700"
                          : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >

                      <Icon
                        size={26}
                        className="text-green-800 mb-3"
                      />

                      <h3 className="font-bold">
                        {type.title}
                      </h3>

                      <p className="text-xs text-gray-500 mt-2">
                        {type.description}
                      </p>

                    </button>
                  );
                })}

              </div>

              <div className="grid sm:grid-cols-2 gap-4">

                <div>
                  <label className="block font-medium mb-2">
                    Select Date
                  </label>

                  <input
                    type="date"
                    min={getDate()}
                    value={form.date}
                    disabled={busy}
                    onChange={(e) =>
                      changeField("date", e.target.value)
                    }
                    className={inputClass}
                    required
                  />
                </div>

                {form.overrideType !== "CLOSED" && (
                  <>

                    <div>
                      <label className="block font-medium mb-2">
                        Start Time
                      </label>

                      <input
                        type="time"
                        step="900"
                        value={form.startTime}
                        disabled={busy}
                        onChange={(e) =>
                          changeField(
                            "startTime",
                            e.target.value
                          )
                        }
                        className={inputClass}
                        required
                      />
                    </div>

                    <div>
                      <label className="block font-medium mb-2">
                        End Time
                      </label>

                      <input
                        type="time"
                        step="900"
                        value={form.endTime}
                        disabled={busy}
                        onChange={(e) =>
                          changeField(
                            "endTime",
                            e.target.value
                          )
                        }
                        className={inputClass}
                        required
                      />
                    </div>

                  </>
                )}

                {form.overrideType === "CUSTOM_PRICE" && (
                  <div>

                    <label className="block font-medium mb-2">
                      Special Hourly Rate (₹)
                    </label>

                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={form.hourlyRate}
                      disabled={busy}
                      onChange={(e) =>
                        changeField(
                          "hourlyRate",
                          e.target.value
                        )
                      }
                      className={inputClass}
                      required
                    />

                  </div>
                )}

              </div>

              <div className="mt-5">

                <label className="block font-medium mb-2">
                  Reason (Optional)
                </label>

                <textarea
                  rows={3}
                  maxLength={255}
                  value={form.reason}
                  disabled={busy}
                  onChange={(e) =>
                    changeField("reason", e.target.value)
                  }
                  placeholder="Holiday, maintenance, special event..."
                  className={inputClass}
                />

              </div>

              <button
                type="submit"
                disabled={busy}
                className="flex items-center gap-2 bg-green-900 text-white rounded-xl px-6 py-3 mt-5 disabled:opacity-50"
              >

                <Plus size={20} />

                {saving
                  ? "Saving..."
                  : "Create Special Schedule"}

              </button>

            </form>

            {/* Existing Overrides */}

            <div className="bg-white border rounded-2xl p-6">

              <h2 className="text-xl font-bold mb-5">
                Saved Special Schedules
              </h2>

              <div className="grid sm:grid-cols-2 gap-4 mb-6">

                <div>
                  <label className="block text-sm mb-2">
                    From Date
                  </label>

                  <input
                    type="date"
                    value={from}
                    disabled={busy}
                    onChange={(e) =>
                      setFrom(e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="block text-sm mb-2">
                    To Date
                  </label>

                  <input
                    type="date"
                    value={to}
                    min={from}
                    disabled={busy}
                    onChange={(e) =>
                      setTo(e.target.value)
                    }
                    className={inputClass}
                  />
                </div>

              </div>

              {listLoading ? (
                <Loader />
              ) : listError ? (
                <p className="text-red-700">
                  {listError}
                </p>
              ) : overrides.length === 0 ? (
                <div className="text-center py-10">

                  <CalendarDays
                    size={40}
                    className="mx-auto text-gray-400 mb-3"
                  />

                  <p className="text-gray-500">
                    No special schedules found.
                  </p>

                </div>
              ) : (
                <div className="space-y-4">

                  {overrides.map((item) => (
                    <div
                      key={item.id}
                      className="border border-gray-200 rounded-xl p-5"
                    >

                      <div className="flex justify-between items-start gap-3">

                        <div>

                          <span
                            className={`text-xs font-semibold px-3 py-1 rounded-full ${
                              colors[item.overrideType] ||
                              "bg-gray-100"
                            }`}
                          >
                            {item.overrideType.replaceAll(
                              "_",
                              " "
                            )}
                          </span>

                          <h3 className="font-bold text-lg mt-3">
                            {item.date}
                          </h3>

                          <p className="text-sm text-gray-600 mt-2">

                            {item.overrideType === "CLOSED"
                              ? "Closed for the entire day"
                              : `${item.startTime?.slice(0, 5)} - ${item.endTime?.slice(0, 5)}`}

                          </p>

                          {item.hourlyRate != null && (
                            <p className="font-semibold text-green-800 mt-2">
                              ₹{item.hourlyRate}/hour
                            </p>
                          )}

                          {item.reason && (
                            <p className="text-sm text-gray-500 mt-2">
                              {item.reason}
                            </p>
                          )}

                        </div>

                        <button
                          disabled={busy}
                          onClick={() =>
                            removeOverride(item.id)
                          }
                          className="flex items-center gap-2 text-red-700 bg-red-50 rounded-lg px-3 py-2 disabled:opacity-50"
                        >

                          <Trash2 size={17} />

                          {deletingId === item.id
                            ? "Removing..."
                            : "Remove"}

                        </button>

                      </div>

                    </div>
                  ))}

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