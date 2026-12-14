import httpClient from "../../../api/httpClient.js";

export const safetyApi = {
  async searchNearby({ lat, lng, radiusKm = 100, category = "ALL", hasSmallKids = false, weather = "CLEAR" }) {
    const { data } = await httpClient.get("/safety/nearby", {
      params: { lat, lng, radiusKm, category, hasSmallKids, weather },
    });
    return data;
  },

  async create(payload) {
    const { data } = await httpClient.post("/safety", payload);
    return data;
  },
};
