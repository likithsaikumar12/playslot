import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CreditCard,
  RefreshCw,
  Search,
} from "lucide-react";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Loader from "../../components/Loader";
import { getErrorMessage } from "../../utils/error";

import {
  getAdminVenues,
  getAllBookings,
  getAllPayments,
} from "../../api/adminApi";

const tabs = [
  {
    id: "venues",
    title: "Venues",
    icon: Building2,
    api: getAdminVenues,
  },
  {
    id: "bookings",
    title: "Bookings",
    icon: CalendarDays,
    api: getAllBookings,
  },
  {
    id: "payments",
    title: "Payments",
    icon: CreditCard,
    api: getAllPayments,
  },
];

const statusColors = {
  ACTIVE: "bg-green-100 text-green-800",
  INACTIVE: "bg-red-100 text-red-800",
  CONFIRMED: "bg-green-100 text-green-800",
  PENDING_PAYMENT: "bg-yellow-100 text-yellow-800",
  CANCELLED: "bg-red-100 text-red-800",
  EXPIRED: "bg-gray-100 text-gray-700",
  SUCCESS: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-800",
  REFUNDED: "bg-blue-100 text-blue-800",
};

const statusOptions = {
  venues: ["ACTIVE", "INACTIVE"],
  bookings: [
    "CONFIRMED",
    "PENDING_PAYMENT",
    "CANCELLED",
    "EXPIRED",
  ],
  payments: ["SUCCESS", "FAILED", "REFUNDED"],
};

function formatMoney(amount) {
  return Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
  });
}

function StatusBadge({ status }) {
  return (
    <span
      className={`px-3 py-1 rounded-full text-xs font-semibold ${
        statusColors[status] || "bg-gray-100"
      }`}
    >
      {status?.replaceAll("_", " ")}
    </span>
  );
}

export default function AdminOperations() {
  const [params, setParams] = useSearchParams();

  const requestedTab = params.get("tab");

  const tab = tabs.some(
    (item) => item.id === requestedTab
  )
    ? requestedTab
    : "venues";

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [refresh, setRefresh] = useState(0);
  const [loadedTab, setLoadedTab] = useState("");

  // Load selected module

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      setError("");
      setData([]);

      try {
        const selected = tabs.find(
          (item) => item.id === tab
        );

        const result = await selected.api();

        if (active) {
          setData(result);
          setLoadedTab(tab);
        }
      } catch (error) {
        if (active) {
          setError(getErrorMessage(error));
          setLoadedTab(tab);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();

    return () => {
      active = false;
    };
  }, [tab, refresh]);

  function changeTab(value) {
    setSearch("");
    setStatus("ALL");
    setParams({ tab: value });
  }

  function getStatus(item) {
    if (tab === "venues") {
      return item.active ? "ACTIVE" : "INACTIVE";
    }

    return item.status;
  }

  // Search and filter

  const currentData = loadedTab === tab ? data : [];

  const filteredData = currentData
    .filter((item) => {
      const query = search.trim().toLowerCase();

      const searchable = [
        item.id,
        item.name,
        item.city,
        item.ownerName,
        item.playerName,
        item.venueName,
        item.bookingId,
        item.transactionId,
        item.paymentMethod,
        item.sportType,
        item.date,
      ]
        .filter((value) => value != null)
        .join(" ")
        .toLowerCase();

      return (
        searchable.includes(query) &&
        (status === "ALL" ||
          getStatus(item) === status)
      );
    })
    .sort((a, b) => b.id - a.id);

  // Calculate statistics

  const stats =
    tab === "venues"
      ? [
          ["Total Venues", currentData.length],
          [
            "Active Venues",
            currentData.filter((v) => v.active).length,
          ],
          [
            "Inactive Venues",
            currentData.filter((v) => !v.active).length,
          ],
        ]
      : tab === "bookings"
      ? [
          ["Total Bookings", currentData.length],
          [
            "Confirmed",
            currentData.filter(
              (b) => b.status === "CONFIRMED"
            ).length,
          ],
          [
            "Pending Payment",
            currentData.filter(
              (b) => b.status === "PENDING_PAYMENT"
            ).length,
          ],
          [
            "Cancelled",
            currentData.filter(
              (b) => b.status === "CANCELLED"
            ).length,
          ],
        ]
      : [
          ["Total Transactions", currentData.length],
          [
            "Successful Mock Payments",
            formatMoney(
              currentData
                .filter((p) => p.status === "SUCCESS")
                .reduce(
                  (sum, p) => sum + Number(p.amount),
                  0
                )
            ),
          ],
          [
            "Failed Payments",
            currentData.filter(
              (p) => p.status === "FAILED"
            ).length,
          ],
          [
            "Refunded Amount",
            formatMoney(
              currentData
                .filter((p) => p.status === "REFUNDED")
                .reduce(
                  (sum, p) => sum + Number(p.amount),
                  0
                )
            ),
          ],
        ];

  const columns =
    tab === "venues"
      ? [
          "ID",
          "Venue",
          "Owner",
          "City",
          "Sport",
          "Price / Hour",
          "Status",
        ]
      : tab === "bookings"
      ? [
          "ID",
          "Player",
          "Venue",
          "Date",
          "Timing",
          "Amount",
          "Status",
        ]
      : [
          "ID",
          "Booking ID",
          "Transaction ID",
          "Method",
          "Amount",
          "Payment Date",
          "Status",
        ];

  function getRow(item) {
    if (tab === "venues") {
      return [
        `#${item.id}`,
        item.name,
        item.ownerName,
        item.city,
        item.sportType?.replaceAll("_", " "),
        formatMoney(item.pricePerHour),
        <StatusBadge status={getStatus(item)} />,
      ];
    }

    if (tab === "bookings") {
      return [
        `#${item.id}`,
        item.playerName,
        item.venueName,
        item.date,
        `${item.startTime?.slice(0, 5)} - ${
          item.endTime?.slice(0, 5)
        }`,
        formatMoney(item.totalAmount),
        <StatusBadge status={item.status} />,
      ];
    }

    return [
      `#${item.id}`,
      `#${item.bookingId}`,
      item.transactionId,
      item.paymentMethod?.replaceAll("_", " "),
      formatMoney(item.amount),
      item.paidAt?.replace("T", " ").slice(0, 16) || "-",
      <StatusBadge status={item.status} />,
    ];
  }

  return (
    <div className="min-h-screen bg-slate-50">

      <Navbar />

      <main className="max-w-7xl mx-auto px-5 py-10 min-h-[75vh]">

        <Link
          to="/admin/dashboard"
          className="inline-flex items-center gap-2 text-gray-600 mb-6"
        >
          <ArrowLeft size={18} />
          Back to Dashboard
        </Link>

        {/* Header */}

        <div className="bg-slate-950 text-white rounded-2xl p-8 mb-8">

          <p className="text-green-300 text-sm font-semibold">
            PLAYSLOT ADMINISTRATION
          </p>

          <h1 className="text-3xl font-bold mt-3">
            Platform Operations
          </h1>

          <p className="text-slate-300 mt-2">
            Monitor venues, reservations and transactions.
          </p>

        </div>

        {/* Navigation Tabs */}

        <div className="grid grid-cols-3 gap-3 mb-8">

          {tabs.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                onClick={() => changeTab(item.id)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-2 p-4 rounded-xl border font-semibold ${
                  tab === item.id
                    ? "bg-slate-900 text-white"
                    : "bg-white text-gray-700"
                }`}
              >
                <Icon size={22} />
                {item.title}
              </button>
            );
          })}

        </div>

        {loading || loadedTab !== tab ? (
          <Loader />
        ) : error ? (
          <div className="bg-white border rounded-xl p-8 text-center">

            <p className="text-red-700">{error}</p>

            <button
              onClick={() => setRefresh((v) => v + 1)}
              className="bg-slate-900 text-white px-5 py-2 rounded-lg mt-4"
            >
              Retry
            </button>

          </div>
        ) : (
          <>

            {/* Statistics */}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

              {stats.map(([title, value]) => (
                <div
                  key={title}
                  className="bg-white border rounded-xl p-5"
                >

                  <p className="text-gray-500 text-sm">
                    {title}
                  </p>

                  <h2 className="text-2xl font-bold mt-3">
                    {value}
                  </h2>

                </div>
              ))}

            </div>

            {/* Search and Filters */}

            <div className="bg-white border rounded-xl p-5 mb-6">

              <div className="grid sm:grid-cols-3 gap-4">

                <div className="relative">

                  <Search
                    size={18}
                    className="absolute left-3 top-4 text-gray-400"
                  />

                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={`Search ${tab}...`}
                    className="w-full border rounded-lg pl-10 pr-4 py-3"
                  />

                </div>

                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="border rounded-lg px-4 py-3"
                >

                  <option value="ALL">
                    All Statuses
                  </option>

                  {statusOptions[tab].map((value) => (
                    <option key={value} value={value}>
                      {value.replaceAll("_", " ")}
                    </option>
                  ))}

                </select>

                <button
                  onClick={() => setRefresh((v) => v + 1)}
                  className="flex items-center justify-center gap-2 border rounded-lg px-4 py-3"
                >
                  <RefreshCw size={18} />
                  Refresh
                </button>

              </div>

              <p className="text-sm text-gray-500 mt-4">
                {filteredData.length} records found
              </p>

            </div>

            {/* Data Table */}

            <div className="bg-white border rounded-xl overflow-x-auto">

              {filteredData.length === 0 ? (
                <div className="text-center p-12 text-gray-500">
                  No records found.
                </div>
              ) : (
                <table className="w-full text-left whitespace-nowrap">

                  <thead className="bg-gray-100 text-sm">

                    <tr>
                      {columns.map((column) => (
                        <th key={column} className="p-4">
                          {column}
                        </th>
                      ))}
                    </tr>

                  </thead>

                  <tbody>

                    {filteredData.map((item) => (
                      <tr
                        key={item.id}
                        className="border-t border-gray-200 hover:bg-gray-50"
                      >

                        {getRow(item).map((value, index) => (
                          <td key={index} className="p-4">
                            {value ?? "-"}
                          </td>
                        ))}

                      </tr>
                    ))}

                  </tbody>

                </table>
              )}

            </div>

            {tab === "payments" && (
              <p className="text-sm text-gray-500 mt-5">
                Payment records are simulated transactions.
                No actual money is transferred.
              </p>
            )}

          </>
        )}

      </main>

      <Footer />

    </div>
  );
}