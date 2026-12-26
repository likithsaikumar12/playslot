import api from './axios'

export const getAllVenues = async () => {
  const response = await api.get('/venues')
  return response.data
}

export const getVenueById = async (id) => {
  const response = await api.get(`/venues/${id}`)
  return response.data
}

export const getAvailableSlots = async (venueId, date) => {
  const response = await api.get(
    `/venues/${venueId}/slots`,
    {
      params: { date }
    }
  )

  return response.data
}
export async function getVenueAvailability(
  venueId,
  date
) {
  const response = await api.get(
    `/venues/${venueId}/availability`,
    {
      params: { date },
    }
  );

  return response.data;
}