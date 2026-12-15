import httpClient from "../../../api/httpClient.js";

export const dispatchApi = {
  async getTowFeed(providerCode, radiusKm = 200) {
    const { data } = await httpClient.get(`/dispatch/tow-feed/${providerCode}`, {
      params: { radiusKm },
    });
    return data;
  },

  async listAlerts(params = {}) {
    const { data } = await httpClient.get("/dispatch/alerts", { params });
    return data;
  },

  async markAlertRead(alertCode) {
    const { data } = await httpClient.patch(`/dispatch/alerts/${alertCode}/read`);
    return data;
  },
};
