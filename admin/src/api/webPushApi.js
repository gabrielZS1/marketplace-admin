import { apiClient } from "./client";

// Rotas de notificação da versão web (PWA) — usadas por src/services/webPush.js.
export const webPushApi = {
  async getConfig() {
    const { data } = await apiClient.get("/push/web/config");
    return data;
  },
  async save(subscription) {
    await apiClient.post("/push/web/subscriptions", subscription);
  },
  async remove(endpoint) {
    await apiClient.post("/push/web/subscriptions/remove", { endpoint });
  },
};
