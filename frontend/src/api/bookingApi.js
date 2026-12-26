import api from './axios'

export const createBooking = async (slotId) => {
  const response = await api.post('/player/bookings', {
    slotId
  })

  return response.data
}

export const getMyBookings = async () => {
  const response = await api.get('/player/bookings')
  return response.data
}

export const cancelBooking = async (bookingId) => {
  const response = await api.patch(
    `/player/bookings/${bookingId}/cancel`
  )

  return response.data
}
export async function createFlexibleBooking(data) {
  const response = await api.post(
    "/player/bookings/flexible",
    data
  );

  return response.data;
}