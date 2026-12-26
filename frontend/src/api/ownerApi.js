import api from "./axios";

// Venue management

export async function getOwnerVenues() {
  const response = await api.get("/owner/venues");
  return response.data;
}

export async function createVenue(data) {
  const response = await api.post("/owner/venues", data);
  return response.data;
}

export async function updateVenue(id, data) {
  const response = await api.put(`/owner/venues/${id}`, data);
  return response.data;
}

export async function activateVenue(id) {
  const response = await api.patch(
    `/owner/venues/${id}/activate`
  );
  return response.data;
}

export async function deactivateVenue(id) {
  const response = await api.patch(
    `/owner/venues/${id}/deactivate`
  );
  return response.data;
}

// Booking management

export async function getOwnerBookings() {
  const response = await api.get("/owner/bookings");
  return response.data;
}

// Weekly timetable

export async function getVenueSchedules(venueId) {
  const response = await api.get(
    `/owner/venues/${venueId}/schedules`
  );
  return response.data;
}

export async function setDailySchedule(venueId, data) {
  const response = await api.put(
    `/owner/venues/${venueId}/schedules/daily`,
    data
  );
  return response.data;
}

export async function setDaySchedule(venueId, day, data) {
  const response = await api.put(
    `/owner/venues/${venueId}/schedules/${day}`,
    data
  );
  return response.data;
}

// Schedule overrides

export async function getScheduleOverrides(venueId, from, to) {
  const response = await api.get(
    `/owner/venues/${venueId}/schedule-overrides`,
    {
      params: { from, to },
    }
  );
  return response.data;
}

export async function createScheduleOverride(venueId, data) {
  const response = await api.post(
    `/owner/venues/${venueId}/schedule-overrides`,
    data
  );
  return response.data;
}

export async function deleteScheduleOverride(venueId, overrideId) {
  const response = await api.delete(
    `/owner/venues/${venueId}/schedule-overrides/${overrideId}`
  );
  return response.data;
}