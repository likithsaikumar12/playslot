import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    ArrowLeft,
    CalendarDays,
    Clock,
    Save,
    Info,
} from "lucide-react";
import toast from "react-hot-toast";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Loader from "../../components/Loader";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/error";

import {
    getOwnerVenues,
    getVenueSchedules,
    setDailySchedule,
    setDaySchedule,
} from "../../api/ownerApi";

const days = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
];

function createDefaultSchedule(rate = 400) {
    return {
        openingTime: "06:00",
        closingTime: "22:00",
        hourlyRate: rate,
        enabled: true,
    };
}

function createWeeklySchedule(rate) {
    return Object.fromEntries(
        days.map((day) => [
            day,
            createDefaultSchedule(rate),
        ])
    );
}

export default function OwnerSchedule() {
    const { user } = useAuth();

    const [venues, setVenues] = useState([]);
    const [venueId, setVenueId] = useState("");
    const [mode, setMode] = useState("daily");

    const [daily, setDaily] = useState(
        createDefaultSchedule()
    );

    const [weekly, setWeekly] = useState(
        createWeeklySchedule(400)
    );

    const [loading, setLoading] = useState(true);
    const [scheduleLoading, setScheduleLoading] =
        useState(false);

    const [saving, setSaving] = useState(false);
    const [scheduleReady, setScheduleReady] =
        useState(false);

    const allowed = user?.approved && user?.enabled;

    const selectedVenue = venues.find(
        (venue) => String(venue.id) === venueId
    );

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

    // Load selected venue timetable

    useEffect(() => {
        if (!venueId || !selectedVenue || !allowed) return;

        let active = true;

        async function loadSchedules() {
            setScheduleLoading(true);
            setScheduleReady(false);

            try {
                const data = await getVenueSchedules(venueId);

                if (!active) return;

                const rate = selectedVenue.pricePerHour;

                const result = createWeeklySchedule(rate);

                // Missing days are not configured yet
                days.forEach((day) => {
                    result[day].enabled = false;
                });

                data.forEach((schedule) => {
                    result[schedule.dayOfWeek] = {
                        openingTime: schedule.openingTime.slice(0, 5),
                        closingTime: schedule.closingTime.slice(0, 5),
                        hourlyRate: schedule.hourlyRate,
                        enabled: schedule.enabled,
                    };
                });

                setWeekly(result);

                setDaily(
                    data.length > 0
                        ? { ...result.MONDAY }
                        : createDefaultSchedule(rate)
                );

                setMode(data.length > 0 ? "weekly" : "daily");
                setScheduleReady(true);

            } catch (error) {
                if (active) {
                    toast.error(getErrorMessage(error));
                }
            } finally {
                if (active) setScheduleLoading(false);
            }
        }

        loadSchedules();

        return () => {
            active = false;
        };
    }, [venueId, selectedVenue, allowed]);

    function changeDaily(field, value) {
        setDaily((previous) => ({
            ...previous,
            [field]: value,
        }));
    }

    function changeWeekly(day, field, value) {
        setWeekly((previous) => ({
            ...previous,
            [day]: {
                ...previous[day],
                [field]: value,
            },
        }));
    }

    // Validate opening time, closing time and price

    function validate(schedule) {
        const { openingTime, closingTime, hourlyRate } =
            schedule;

        if (!openingTime || !closingTime) {
            throw new Error("Select opening and closing times");
        }

        if (openingTime >= closingTime) {
            throw new Error(
                "Closing time must be after opening time"
            );
        }

        const openingMinutes = Number(
            openingTime.split(":")[1]
        );

        const closingMinutes = Number(
            closingTime.split(":")[1]
        );

        if (
            openingMinutes % 15 !== 0 ||
            closingMinutes % 15 !== 0
        ) {
            throw new Error(
                "Timings must follow 15-minute intervals"
            );
        }

        if (
            !Number.isFinite(Number(hourlyRate)) ||
            Number(hourlyRate) <= 0
        ) {
            throw new Error("Enter a valid hourly rate");
        }
    }

    function createPayload(schedule) {
        return {
            openingTime: `${schedule.openingTime}:00`,
            closingTime: `${schedule.closingTime}:00`,
            hourlyRate: Number(schedule.hourlyRate),
            enabled: schedule.enabled,
        };
    }

    // Apply same schedule to all seven days

    async function saveDaily() {
        try {
            validate(daily);
        } catch (error) {
            toast.error(error.message);
            return;
        }

        if (
            !window.confirm(
                "Apply this schedule to all seven days?"
            )
        ) {
            return;
        }

        setSaving(true);

        try {
            await setDailySchedule(
                venueId,
                createPayload(daily)
            );

            setWeekly(
                Object.fromEntries(
                    days.map((day) => [day, { ...daily }])
                )
            );

            toast.success(
                "Everyday schedule saved successfully"
            );
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    }

    // Save individual weekday

    async function saveDay(day) {
        try {
            validate(weekly[day]);
        } catch (error) {
            toast.error(error.message);
            return;
        }

        setSaving(true);

        try {
            await setDaySchedule(
                venueId,
                day,
                createPayload(weekly[day])
            );

            toast.success(`${day} schedule saved`);
        } catch (error) {
            toast.error(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    }

    const inputClass =
        "w-full border border-gray-300 rounded-lg px-3 py-3 outline-none focus:border-green-700";

    function renderFields(schedule, onChange) {
        return (
            <div className="grid sm:grid-cols-3 gap-4">

                <div>
                    <label className="block text-sm mb-2">
                        Opening Time
                    </label>

                    <input
                        type="time"
                        step="900"
                        value={schedule.openingTime}
                        disabled={saving}
                        onChange={(e) =>
                            onChange("openingTime", e.target.value)
                        }
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className="block text-sm mb-2">
                        Closing Time
                    </label>

                    <input
                        type="time"
                        step="900"
                        value={schedule.closingTime}
                        disabled={saving}
                        onChange={(e) =>
                            onChange("closingTime", e.target.value)
                        }
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className="block text-sm mb-2">
                        Hourly Rate (₹)
                    </label>

                    <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={schedule.hourlyRate}
                        disabled={saving}
                        onChange={(e) =>
                            onChange("hourlyRate", e.target.value)
                        }
                        className={inputClass}
                    />
                </div>

            </div>
        );
    }

    return (
        <div className="min-h-screen bg-stone-50">

            <Navbar />

            <main className="max-w-6xl mx-auto px-5 py-10 min-h-[75vh]">

                <Link
                    to="/owner/dashboard"
                    className="inline-flex items-center gap-2 text-gray-600 mb-6"
                >
                    <ArrowLeft size={18} />
                    Back to Dashboard
                </Link>

                <div className="bg-green-950 text-white rounded-2xl p-8 mb-8">

                    <CalendarDays size={32} />

                    <h1 className="text-3xl font-bold mt-4">
                        Venue Timetable
                    </h1>
                    <Link
                        to="/owner/overrides"
                        className="inline-block bg-white text-green-950 font-semibold px-5 py-3 rounded-lg mt-4"
                    >
                        Manage Special Schedules
                    </Link>

                    <p className="text-green-200 mt-2">
                        Configure recurring opening hours and pricing.
                    </p>

                </div>

                {!allowed ? (
                    <div className="bg-white rounded-xl border p-8 text-center">
                        Your account must be active and approved.
                    </div>
                ) : loading ? (
                    <Loader />
                ) : venues.length === 0 ? (
                    <div className="bg-white rounded-xl border p-8 text-center">

                        <h2 className="text-xl font-bold">
                            No venues available
                        </h2>

                        <Link
                            to="/owner/venues"
                            className="inline-block mt-4 text-green-700"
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
                                disabled={saving}
                                onChange={(e) => {
                                    setScheduleReady(false);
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

                        {/* Schedule Modes */}

                        <div className="grid grid-cols-2 gap-4 mb-6">

                            <button
                                disabled={saving}
                                onClick={() => setMode("daily")}
                                className={`p-4 rounded-xl border font-semibold ${mode === "daily"
                                        ? "bg-green-900 text-white"
                                        : "bg-white text-gray-700"
                                    }`}
                            >
                                Everyday Schedule
                            </button>

                            <button
                                disabled={saving}
                                onClick={() => setMode("weekly")}
                                className={`p-4 rounded-xl border font-semibold ${mode === "weekly"
                                        ? "bg-green-900 text-white"
                                        : "bg-white text-gray-700"
                                    }`}
                            >
                                Day-wise Schedule
                            </button>

                        </div>

                        {scheduleLoading ? (
                            <Loader />
                        ) : !scheduleReady ? (
                            <p className="text-red-700">
                                Unable to load timetable. Refresh the page.
                            </p>
                        ) : mode === "daily" ? (

                            /* Everyday Schedule */

                            <div className="bg-white border rounded-2xl p-6">

                                <div className="flex items-center gap-3 mb-5">

                                    <Clock className="text-green-800" />

                                    <h2 className="text-xl font-bold">
                                        Same Schedule Every Day
                                    </h2>

                                </div>

                                <label className="flex items-center gap-3 mb-6">

                                    <input
                                        type="checkbox"
                                        checked={daily.enabled}
                                        disabled={saving}
                                        onChange={(e) =>
                                            changeDaily("enabled", e.target.checked)
                                        }
                                        className="w-5 h-5 accent-green-800"
                                    />

                                    Venue open every day

                                </label>

                                {renderFields(daily, changeDaily)}

                                <button
                                    disabled={saving}
                                    onClick={saveDaily}
                                    className="flex items-center justify-center gap-2 bg-green-900 text-white rounded-xl px-6 py-3 mt-6 disabled:opacity-50"
                                >
                                    <Save size={18} />

                                    {saving
                                        ? "Saving..."
                                        : "Apply to All Days"}

                                </button>

                            </div>
                        ) : (

                            /* Weekly Schedule */

                            <div className="space-y-4">

                                {days.map((day) => (
                                    <div
                                        key={day}
                                        className="bg-white border rounded-xl p-5"
                                    >

                                        <div className="flex justify-between items-center mb-5">

                                            <h2 className="font-bold text-lg capitalize">
                                                {day.toLowerCase()}
                                            </h2>

                                            <label className="flex items-center gap-2">

                                                <input
                                                    type="checkbox"
                                                    checked={weekly[day].enabled}
                                                    disabled={saving}
                                                    onChange={(e) =>
                                                        changeWeekly(
                                                            day,
                                                            "enabled",
                                                            e.target.checked
                                                        )
                                                    }
                                                    className="w-5 h-5 accent-green-800"
                                                />

                                                <span
                                                    className={
                                                        weekly[day].enabled
                                                            ? "text-green-700"
                                                            : "text-red-600"
                                                    }
                                                >
                                                    {weekly[day].enabled
                                                        ? "Open"
                                                        : "Closed"}
                                                </span>

                                            </label>

                                        </div>

                                        {renderFields(
                                            weekly[day],
                                            (field, value) =>
                                                changeWeekly(day, field, value)
                                        )}

                                        <div className="flex justify-end mt-4">

                                            <button
                                                disabled={saving}
                                                onClick={() => saveDay(day)}
                                                className="flex items-center gap-2 bg-green-900 text-white px-5 py-2 rounded-lg disabled:opacity-50"
                                            >
                                                <Save size={16} />
                                                Save Day
                                            </button>

                                        </div>

                                    </div>
                                ))}

                            </div>
                        )}

                        <div className="flex items-start gap-3 bg-green-50 border border-green-200 rounded-xl p-5 mt-8">

                            <Info
                                size={22}
                                className="text-green-800 shrink-0"
                            />

                            <div>

                                <h3 className="font-semibold text-green-900">
                                    Automatic Availability
                                </h3>

                                <p className="text-sm text-green-800 mt-2">
                                    Your saved timetable repeats every week.
                                    Players can select available timings in
                                    15-minute intervals with a minimum
                                    booking duration of 30 minutes.
                                </p>

                            </div>

                        </div>

                    </>
                )}

            </main>

            <Footer />

        </div>
    );
}