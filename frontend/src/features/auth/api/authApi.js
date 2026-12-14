import httpClient from "../../../api/httpClient.js";

export const authApi = {
  async login(payload) {
    const { data } = await httpClient.post("/auth/login", payload);
    return data;
  },
  async register(payload) {
    const { data } = await httpClient.post("/auth/register", payload);
    return data;
  },
  async me() {
    const { data } = await httpClient.get("/auth/me");
    return data;
  },
};
