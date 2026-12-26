import { Routes, Route, Navigate } from 'react-router-dom'

import Home from './pages/Home'
import Venues from './pages/Venues'
import VenueDetails from './pages/VenueDetails'

import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'

import ProtectedRoute from './routes/ProtectedRoute'

import BookingSummary from './pages/player/BookingSummary'

import PlayerDashboard from './pages/player/PlayerDashboard'

import MyBookings from "./pages/player/MyBookings";
import PlayerProfile from "./pages/player/PlayerProfile";

import OwnerDashboard from "./pages/owner/OwnerDashboard";

import OwnerVenues from "./pages/owner/OwnerVenues";

import OwnerSchedule from "./pages/owner/OwnerSchedule";
import OwnerOverrides from "./pages/owner/OwnerOverrides";

import OwnerBookings from "./pages/owner/OwnerBookings";

import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminOperations from "./pages/admin/AdminOperations";

import AccountProfile from "./pages/AccountProfile";


export default function App() {
  return (
    <Routes>

      {/* Public pages */}

      <Route path="/" element={<Home />} />

      <Route path="/venues" element={<Venues />} />

      <Route path="/venues/:id" element={<VenueDetails />} />

      <Route path="/login" element={<Login />} />

      <Route path="/register" element={<Register />} />

      {/* Player dashboard */}

      <Route
        path="/player/dashboard"
        element={
          <ProtectedRoute allowedRoles={['PLAYER']}>
            <PlayerDashboard />
          </ProtectedRoute>
        }
      />



      {/* Admin dashboard */}

      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

      <Route
        path="/player/bookings/:bookingId/summary"
        element={
          <ProtectedRoute allowedRoles={['PLAYER']}>
            <BookingSummary />
          </ProtectedRoute>
        }
      />
      <Route
        path="/player/bookings"
        element={
          <ProtectedRoute allowedRoles={["PLAYER"]}>
            <MyBookings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/player/profile"
        element={
          <ProtectedRoute allowedRoles={["PLAYER"]}>
            <PlayerProfile />
          </ProtectedRoute>
        }
      />

      {/* Owner dashboard */}

      <Route
        path="/owner/dashboard"
        element={
          <ProtectedRoute allowedRoles={["OWNER"]}>
            <OwnerDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/owner/venues"
        element={
          <ProtectedRoute allowedRoles={["OWNER"]}>
            <OwnerVenues />
          </ProtectedRoute>
        }
      />
      <Route
        path="/owner/schedule"
        element={
          <ProtectedRoute allowedRoles={["OWNER"]}>
            <OwnerSchedule />
          </ProtectedRoute>
        }
      />
      <Route
        path="/owner/overrides"
        element={
          <ProtectedRoute allowedRoles={["OWNER"]}>
            <OwnerOverrides />
          </ProtectedRoute>
        }
      />
      <Route
        path="/owner/bookings"
        element={
          <ProtectedRoute allowedRoles={["OWNER"]}>
            <OwnerBookings />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminUsers />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/operations"
        element={
          <ProtectedRoute allowedRoles={["ADMIN"]}>
            <AdminOperations />
          </ProtectedRoute>
        }
      />
      <Route
        path="/account/profile"
        element={
          <ProtectedRoute allowedRoles={["PLAYER", "OWNER", "ADMIN"]}>
            <AccountProfile />
          </ProtectedRoute>
        }
      />



    </Routes>
  )
}