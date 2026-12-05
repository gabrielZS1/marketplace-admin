import axios from "axios";
import { secureStorage } from "../utils/secureStorage";

// Definido em .env como EXPO_PUBLIC_API_URL (Expo injeta no build).
// Fallback = backend de staging no Render.
const BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  "https://glowly-backend-fkqe.onrender.com/api";

export const apiClient = axios.create({
  baseURL: BASE_URL,
  // Render free hiberna após 15 min → 1ª requisição pode levar ~50s.
  timeout: 60000,
});

apiClient.interceptors.request.use(async (config) => {
  const token = await secureStorage.getToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// ---------------------------------------------------------------------------
// Renovação automática da sessão
//
// O token de acesso dura ~30 min. Quando uma chamada volta 401, trocamos o token de
// renovação por um par novo e repetimos a chamada — a pessoa nem percebe.
//  - Uma renovação por vez: se várias telas pedirem dados juntas, todas esperam a mesma
//    (o backend invalida o token de renovação usado; duas renovações paralelas fariam
//    a segunda ser recusada e derrubar a sessão).
//  - Só sai da conta se o SERVIDOR recusar a renovação. Sem internet / servidor lento
//    não desloga ninguém.
// ---------------------------------------------------------------------------

const AUTH_ROUTES = ["/auth/login", "/auth/refresh", "/auth/google", "/auth/register", "/auth/logout"];

let refreshing = null;

export function refreshSession() {
  if (!refreshing) {
    refreshing = (async () => {
      const refreshToken = await secureStorage.getRefreshToken();
      if (!refreshToken) {
        const error = new Error("Sessão expirada. Entre novamente.");
        error.authFailed = true;
        throw error;
      }
      try {
        // axios "puro": sem os interceptors (evita loop de renovação).
        const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken }, { timeout: 60000 });
        await secureStorage.saveSession(data);
        return data.token;
      } catch (err) {
        // Resposta do servidor (token inválido/expirado/revogado) = sessão acabou de verdade.
        if (err?.response) err.authFailed = true;
        throw err;
      }
    })().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

async function endSession() {
  await secureStorage.removeToken();
  import("../store/authStore")
    .then(({ useAuthStore }) => useAuthStore.setState({ user: null, token: null }))
    .catch(() => {});
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const data = error.response?.data;
    const original = error.config;

    // Token de acesso vencido: renova e repete a chamada uma vez.
    const isAuthRoute = AUTH_ROUTES.some((route) => original?.url?.includes(route));
    if (error.response?.status === 401 && original && !original._retried && !isAuthRoute) {
      original._retried = true;
      try {
        const token = await refreshSession();
        original.headers = { ...original.headers, Authorization: `Bearer ${token}` };
        return apiClient(original);
      } catch (refreshError) {
        if (refreshError?.authFailed) {
          await endSession();
          return Promise.reject({ ...error, authFailed: true, message: "Sua sessão expirou. Entre novamente." });
        }
        // Sem conexão durante a renovação: não desloga, só avisa.
        return Promise.reject({ ...error, message: "Erro de conexão. Tente novamente." });
      }
    }

    // Assinatura bloqueada (trial expirado / pagamento suspenso):
    // trava o app e manda pra tela de renovação.
    if (error.response?.status === 403 && data?.error === "SUBSCRIPTION_BLOCKED") {
      import("../store/businessStore")
        .then(({ useBusinessStore }) => {
          useBusinessStore.getState().applyBlock(data.reason);
        })
        .catch(() => {});
    }

    // Senha temporária ainda não trocada: o app mostra a tela de troca de senha.
    if (error.response?.status === 403 && data?.error === "PASSWORD_CHANGE_REQUIRED") {
      import("../store/authStore")
        .then(({ useAuthStore }) => {
          useAuthStore.getState().requirePasswordChange();
        })
        .catch(() => {});
    }

    const message = data?.message || "Erro de conexão. Tente novamente.";
    return Promise.reject({ ...error, message });
  }
);
