import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Users,
  ShieldCheck,
  Search,
  RefreshCw,
} from "lucide-react";
import toast from "react-hot-toast";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Loader from "../../components/Loader";
import { getErrorMessage } from "../../utils/error";

import {
  getAllUsers,
  blockUser,
  unblockUser,
  approveOwner,
  revokeOwner,
} from "../../api/adminApi";

export default function AdminUsers() {
  const [searchParams, setSearchParams] = useSearchParams();

  const mode =
    searchParams.get("mode") === "owners"
      ? "owners"
      : "users";

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const [search, setSearch] = useState("");
  const [role, setRole] = useState("ALL");
  const [status, setStatus] = useState("ALL");

  async function loadUsers() {
    setLoading(true);
    setError("");

    try {
      const data = await getAllUsers();
      setUsers(data);
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  function changeMode(value) {
    setSearchParams({ mode: value });
    setSearch("");
    setRole("ALL");
    setStatus("ALL");
  }

  // User and owner statistics

  const owners = users.filter(
    (user) => user.role === "OWNER"
  );

  const pendingOwners = owners.filter(
    (user) => !user.approved
  );

  const activeUsers = users.filter(
    (user) => user.enabled
  );

  const blockedUsers = users.filter(
    (user) => !user.enabled
  );

  // Search and filter

  const filteredUsers = users
    .filter((user) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        (user.fullName || "").toLowerCase().includes(query) ||
        (user.email || "").toLowerCase().includes(query) ||
        String(user.phone || "").includes(query) ||
        String(user.id).includes(query);

      const matchesRole =
        mode === "owners"
          ? user.role === "OWNER"
          : role === "ALL" || user.role === role;

      const matchesStatus =
        status === "ALL" ||
        (status === "ACTIVE" && user.enabled) ||
        (status === "BLOCKED" && !user.enabled) ||
        (status === "PENDING" &&
          user.role === "OWNER" &&
          !user.approved) ||
        (status === "APPROVED" &&
          user.role === "OWNER" &&
          user.approved);

      return (
        matchesSearch &&
        matchesRole &&
        matchesStatus
      );
    })
    .sort((a, b) => b.id - a.id);

  // Block, unblock, approve and revoke

  async function handleAction(user, action) {
    const actions = {
      block: {
        api: blockUser,
        message: "User blocked successfully",
      },
      unblock: {
        api: unblockUser,
        message: "User unblocked successfully",
      },
      approve: {
        api: approveOwner,
        message: "Owner approved successfully",
      },
      revoke: {
        api: revokeOwner,
        message: "Owner approval revoked",
      },
    };

    if (
      !window.confirm(
        `Are you sure you want to ${action} ${user.fullName}?`
      )
    ) {
      return;
    }

    setBusyId(user.id);

    try {
      await actions[action].api(user.id);
      toast.success(actions[action].message);
      await loadUsers();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  const inputClass =
    "w-full border border-gray-300 rounded-lg px-4 py-3 outline-none focus:border-green-700";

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
          <ShieldCheck size={32} />

          <h1 className="text-3xl font-bold mt-4">
            User & Owner Management
          </h1>

          <p className="text-slate-300 mt-2">
            Manage accounts and owner approvals.
          </p>
        </div>

        {/* Statistics */}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

          {[
            ["Total Users", users.length],
            ["Active Accounts", activeUsers.length],
            ["Blocked Accounts", blockedUsers.length],
            ["Pending Owners", pendingOwners.length],
          ].map(([title, value]) => (
            <div
              key={title}
              className="bg-white border rounded-xl p-5"
            >
              <p className="text-gray-500 text-sm">
                {title}
              </p>

              <h2 className="text-3xl font-bold mt-2">
                {value}
              </h2>
            </div>
          ))}

        </div>

        {/* Navigation Tabs */}

        <div className="grid grid-cols-2 gap-4 mb-6">

          <button
            onClick={() => changeMode("users")}
            className={`flex items-center justify-center gap-2 p-4 rounded-xl border font-semibold ${
              mode === "users"
                ? "bg-slate-900 text-white"
                : "bg-white"
            }`}
          >
            <Users size={20} />
            All Users
          </button>

          <button
            onClick={() => changeMode("owners")}
            className={`flex items-center justify-center gap-2 p-4 rounded-xl border font-semibold ${
              mode === "owners"
                ? "bg-slate-900 text-white"
                : "bg-white"
            }`}
          >
            <ShieldCheck size={20} />
            Owner Verification
          </button>

        </div>

        {/* Filters */}

        <div className="bg-white border rounded-xl p-5 mb-6">

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">

            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-4 text-gray-400"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search users..."
                className={`${inputClass} pl-10`}
              />
            </div>

            {mode === "users" && (
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className={inputClass}
              >
                <option value="ALL">All Roles</option>
                <option value="PLAYER">Player</option>
                <option value="OWNER">Owner</option>
                <option value="ADMIN">Admin</option>
              </select>
            )}

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className={inputClass}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="BLOCKED">Blocked</option>
              <option value="PENDING">Pending Approval</option>
              <option value="APPROVED">Approved Owners</option>
            </select>

            <button
              disabled={loading || busyId !== null}
              onClick={loadUsers}
              className="flex items-center justify-center gap-2 border rounded-lg px-4 py-3"
            >
              <RefreshCw size={18} />
              Refresh
            </button>

          </div>

          <p className="text-gray-500 text-sm mt-4">
            {filteredUsers.length} accounts found
          </p>

        </div>

        {/* User Table */}

        {loading ? (
          <Loader />
        ) : error ? (
          <div className="bg-white border rounded-xl p-8 text-center">
            <p className="text-red-700">{error}</p>

            <button
              onClick={loadUsers}
              className="bg-slate-900 text-white px-5 py-2 rounded-lg mt-4"
            >
              Retry
            </button>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="bg-white border rounded-xl p-12 text-center">
            No accounts found.
          </div>
        ) : (
          <div className="bg-white border rounded-xl overflow-x-auto">

            <table className="w-full text-left whitespace-nowrap">

              <thead className="bg-gray-100 text-sm">
                <tr>
                  <th className="p-4">ID</th>
                  <th className="p-4">User</th>
                  <th className="p-4">Phone</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">Account Status</th>
                  <th className="p-4">Approval</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>

              <tbody>

                {filteredUsers.map((user) => (
                  <tr
                    key={user.id}
                    className="border-t border-gray-200 hover:bg-gray-50"
                  >

                    <td className="p-4">
                      #{user.id}
                    </td>

                    <td className="p-4">
                      <p className="font-semibold">
                        {user.fullName}
                      </p>

                      <p className="text-sm text-gray-500">
                        {user.email}
                      </p>
                    </td>

                    <td className="p-4">
                      {user.phone || "-"}
                    </td>

                    <td className="p-4 font-medium">
                      {user.role}
                    </td>

                    <td className="p-4">

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          user.enabled
                            ? "bg-green-100 text-green-800"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {user.enabled ? "Active" : "Blocked"}
                      </span>

                    </td>

                    <td className="p-4">

                      {user.role === "OWNER" ? (
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold ${
                            user.approved
                              ? "bg-green-100 text-green-800"
                              : "bg-yellow-100 text-yellow-800"
                          }`}
                        >
                          {user.approved
                            ? "Approved"
                            : "Pending"}
                        </span>
                      ) : (
                        "-"
                      )}

                    </td>

                    <td className="p-4">

                      {user.role === "ADMIN" ? (
                        <span className="text-gray-400 text-sm">
                          Protected Account
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-2">

                          <button
                            disabled={busyId !== null}
                            onClick={() =>
                              handleAction(
                                user,
                                user.enabled
                                  ? "block"
                                  : "unblock"
                              )
                            }
                            className={`px-3 py-2 rounded-lg text-sm font-semibold disabled:opacity-50 ${
                              user.enabled
                                ? "bg-red-50 text-red-700"
                                : "bg-green-50 text-green-700"
                            }`}
                          >
                            {user.enabled
                              ? "Block"
                              : "Unblock"}
                          </button>

                          {user.role === "OWNER" && (
                            <button
                              disabled={busyId !== null}
                              onClick={() =>
                                handleAction(
                                  user,
                                  user.approved
                                    ? "revoke"
                                    : "approve"
                                )
                              }
                              className={`px-3 py-2 rounded-lg text-sm font-semibold disabled:opacity-50 ${
                                user.approved
                                  ? "bg-orange-100 text-orange-800"
                                  : "bg-green-900 text-white"
                              }`}
                            >
                              {user.approved
                                ? "Revoke"
                                : "Approve"}
                            </button>
                          )}

                        </div>
                      )}

                    </td>

                  </tr>
                ))}

              </tbody>

            </table>

          </div>
        )}

      </main>

      <Footer />
    </div>
  );
}