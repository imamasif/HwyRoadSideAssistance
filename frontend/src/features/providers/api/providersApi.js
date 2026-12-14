import httpClient from "../../../api/httpClient.js";

export const providersApi = {
  async searchNearby({ lat, lng, radiusKm = 100, type = "ALL", weather = "CLEAR" }) {
    const { data } = await httpClient.get("/providers/nearby", {
      params: { lat, lng, radiusKm, type, weather },
    });
    return data;
  },

  async listAll(type = "ALL") {
    const { data } = await httpClient.get("/providers", { params: { type } });
    return data;
  },

  async create(payload) {
    const { data } = await httpClient.post("/providers", payload);
    return data;
  },

  async updateLiveGps(providerCode, payload) {
    const { data } = await httpClient.patch(`/providers/${providerCode}/live-gps`, payload);
    return data;
  },
};
