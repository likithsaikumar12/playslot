import api from "./axios";

// User Management

export async function getAllUsers() {
  const response = await api.get("/admin/users");
  return response.data;
}

export async function getUserById(id) {
  const response = await api.get(`/admin/users/${id}`);
  return response.data;
}

export async function getUsersByRole(role) {
  const response = await api.get(`/admin/users/role/${role}`);
  return response.data;
}

export async function blockUser(id) {
  const response = await api.patch(`/admin/users/${id}/block`);
  return response.data;
}

export async function unblockUser(id) {
  const response = await api.patch(`/admin/users/${id}/unblock`);
  return response.data;
}

// Owner Verification

export async function getPendingOwners() {
  const response = await api.get("/admin/owners/pending");
  return response.data;
}

export async function approveOwner(id) {
  const response = await api.patch(`/admin/owners/${id}/approve`);
  return response.data;
}

export async function revokeOwner(id) {
  const response = await api.patch(`/admin/owners/${id}/revoke`);
  return response.data;
}

// Booking Management

export async function getAllBookings() {
  const response = await api.get("/admin/bookings");
  return response.data;
}

// Payment Management

export async function getAllPayments() {
  const response = await api.get("/admin/payments");
  return response.data;
}

// Venue Management

export async function getAdminVenues() {
  const response = await api.get("/admin/venues");
  return response.data;
}
