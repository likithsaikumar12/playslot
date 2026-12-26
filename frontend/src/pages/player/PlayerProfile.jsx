import { Link } from "react-router-dom";

import {
  User,
  Mail,
  Phone,
  ShieldCheck,
  CalendarDays,
  Ticket,
  Search,
} from "lucide-react";

import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";

import { useAuth } from "../../context/AuthContext";

export default function PlayerProfile() {
  const { user } = useAuth();

  const fields = [
    {
      label: "Full Name",
      value: user?.fullName,
      icon: User,
    },
    {
      label: "Email Address",
      value: user?.email,
      icon: Mail,
    },
    {
      label: "Phone Number",
      value: user?.phone,
      icon: Phone,
    },
    {
      label: "Account Role",
      value: user?.role,
      icon: ShieldCheck,
    },
    {
      label: "Account Status",
      value: user?.enabled ? "Active" : "Disabled",
      icon: ShieldCheck,
    },
  ];

  const links = [
    {
      title: "Dashboard",
      description: "View your account overview",
      path: "/player/dashboard",
      icon: CalendarDays,
    },
    {
      title: "My Bookings",
      description: "Manage your reservations",
      path: "/player/bookings",
      icon: Ticket,
    },
    {
      title: "Explore Venues",
      description: "Find your next playing session",
      path: "/venues",
      icon: Search,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50">

      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-10">

        <h1 className="text-3xl font-bold">
          My Profile
        </h1>

        <p className="mt-2 text-slate-500">
          View your PlaySlot account information.
        </p>

        {/* Profile header */}

        <div className="mt-6 rounded-2xl bg-green-950 p-8 text-white">

          <div className="flex items-center gap-5">

            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-green-200 text-3xl font-bold text-green-950">

              {user?.fullName?.charAt(0).toUpperCase() || "P"}

            </div>

            <div className="min-w-0">

              <h2 className="break-words text-2xl font-bold">
                {user?.fullName}
              </h2>

              <p className="mt-1 break-all text-green-200">
                {user?.email}
              </p>

              <span className="mt-3 inline-block rounded-full bg-green-800 px-3 py-1 text-xs">
                PLAYER
              </span>

            </div>

          </div>

        </div>

        {/* Account information */}

        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">

          <h2 className="text-xl font-bold">
            Personal Information
          </h2>

          <div className="mt-5 grid gap-4 md:grid-cols-2">

            {fields.map((field) => {

              const Icon = field.icon;

              return (

                <div
                  key={field.label}
                  className="flex items-center gap-4 rounded-xl bg-slate-50 p-4"
                >

                  <Icon
                    size={22}
                    className="shrink-0 text-green-700"
                  />

                  <div className="min-w-0">

                    <p className="text-sm text-slate-500">
                      {field.label}
                    </p>

                    <p className="mt-1 break-words font-semibold">
                      {field.value ?? "Not available"}
                    </p>

                  </div>

                </div>

              );

            })}

          </div>

        </div>

        {/* Quick links */}

        <h2 className="mt-8 text-xl font-bold">
          Quick Actions
        </h2>

        <div className="mt-4 grid gap-4 md:grid-cols-3">

          {links.map((item) => {

            const Icon = item.icon;

            return (

              <Link
                key={item.path}
                to={item.path}
                className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-green-600 hover:shadow-md"
              >

                <Icon
                  size={28}
                  className="text-green-700"
                />

                <h3 className="mt-3 font-bold">
                  {item.title}
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  {item.description}
                </p>

              </Link>

            );

          })}

        </div>

      </main>

      <Footer />

    </div>
  );
}