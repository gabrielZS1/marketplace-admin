import { apiClient } from "./client";
import { appendImage, uploadHeaders } from "../utils/imageUpload";

// Listar funcionários ativos
export async function getEmployees(businessId) {
  const response = await apiClient.get(
    `/businesses/${businessId}/employees`
  );

  return response.data;
}

// Criar funcionário
export async function createEmployee(businessId, data) {
  const response = await apiClient.post(
    `/businesses/${businessId}/employees`,
    data
  );

  return response.data;
}


// Desativar funcionário
export async function deleteEmployee(
  businessId,
  employeeId
) {
  const response = await apiClient.delete(
    `/businesses/${businessId}/employees/${employeeId}`
  );

  return response.data;
}

export async function updateEmployee(
  businessId,
  employeeId,
  data
) {
  const response = await apiClient.patch(
    `/businesses/${businessId}/employees/${employeeId}`,
    data
  );

  return response.data;
}

// Foto do funcionário — o próprio funcionário ou o dono. Retorna { photoUrl }.
export async function uploadEmployeePhoto(businessId, employeeId, imageUri) {
  const formData = new FormData();

  // No navegador (PWA) a foto precisa ir como arquivo de verdade — ver imageUpload.js.
  await appendImage(formData, imageUri, "photo");

  const response = await apiClient.post(
    `/businesses/${businessId}/employees/${employeeId}/photo`,
    formData,
    { headers: uploadHeaders(), timeout: 120000 }
  );

  return response.data;
}

// Dono redefine a senha do funcionário. `password` opcional (vazio = gera temporária).
// Retorna { password }.
export async function resetEmployeePassword(businessId, employeeId, password) {
  const response = await apiClient.patch(
    `/businesses/${businessId}/employees/${employeeId}/password`,
    password ? { password } : {}
  );
  return response.data;
}