import { apiClient } from "./client";

export const appointmentApi = {
  async listByBusiness(businessId) {
    const { data } = await apiClient.get(
      `/appointments/business/${businessId}`
    );

    return data;
  },

  // Agendamento marcado pelo próprio estabelecimento para um cliente sem conta.
  // payload: { serviceId, employeeId, startsAt (ISO), clientName, clientPhone?, notes? }
  async createManual(businessId, payload) {
    const { data } = await apiClient.post(
      `/appointments/business/${businessId}`,
      payload
    );

    return data;
  },

  async updateStatus(appointmentId, status) {
    const { data } = await apiClient.patch(
      `/appointments/${appointmentId}/status`,
      {
        status,
      }
    );

    return data;
  },
};