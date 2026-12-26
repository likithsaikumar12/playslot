import api from "./axios";

export async function makePayment(data) {
  const response = await api.post(
    "/player/payments",
    data
  );

  return response.data;
}

export async function getMyPayments() {
  const response = await api.get(
    "/player/payments"
  );

  return response.data;
}