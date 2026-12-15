import httpClient from "../../../api/httpClient.js";

export const sosApi = {
  async list(params = {}) {
    const { data } = await httpClient.get("/sos", { params });
    return data;
  },

  async getByCode(sosCode) {
    const { data } = await httpClient.get(`/sos/${sosCode}`);
    return data;
  },

  async create(payload) {
    const { data } = await httpClient.post("/sos", payload);
    return data;
  },

  async listBids(sosCode) {
    const { data } = await httpClient.get(`/bids/sos/${sosCode}`);
    return data;
  },

  async requestNearbyOffers(sosCode) {
    const { data } = await httpClient.post(`/bids/sos/${sosCode}/request-offers`);
    return data;
  },

  async submitBid(payload) {
    const { data } = await httpClient.post("/bids", payload);
    return data;
  },

  async commitBid(bidCode) {
    const { data } = await httpClient.post(`/bids/${bidCode}/commit`);
    return data;
  },

  async driverAcknowledge(sosCode) {
    const { data } = await httpClient.post(`/sos/${sosCode}/driver-acknowledge`);
    return data;
  },

  async getTracking(sosCode) {
    const { data } = await httpClient.get(`/sos/${sosCode}/tracking`);
    return data;
  },

  async stepTracking(sosCode, stepFraction = 0.2) {
    const { data } = await httpClient.post(`/sos/${sosCode}/tracking/step`, { stepFraction });
    return data;
  },

  async updateTrackingLocation(sosCode, payload) {
    const { data } = await httpClient.post(`/sos/${sosCode}/tracking/location`, payload);
    return data;
  },

  async checkoutPayment(payload) {
    const { data } = await httpClient.post("/payments/checkout", payload);
    return data;
  },

  async getPaymentBySos(sosCode) {
    const { data } = await httpClient.get(`/payments/sos/${sosCode}`);
    return data;
  },

  async submitReview(payload) {
    const { data } = await httpClient.post("/reviews", payload);
    return data;
  },

  async listReviews(params = {}) {
    const { data } = await httpClient.get("/reviews", { params });
    return data;
  },
};
