import { Platform } from "react-native";
import { create } from "zustand";
import { authApi } from "../api/authApi";
import { apiClient } from "../api/client";
import { secureStorage } from "../utils/secureStorage";
import { consumeGoogleRedirect, signInWithGoogle } from "../services/googleSignIn";
import { registerForPushNotificationsAsync } from "../../pushNotifications";
import { getNotificationsEnabled } from "../utils/notificationPref";
import { disableWebPush, syncWebPush } from "../services/webPush";
import { webPushApi } from "../api/webPushApi";
import logger from "../utils/logger";

const ALLOWED_ROLES = ["BUSINESS_OWNER", "EMPLOYEE"];

export async function setupPushNotifications() {
  try {
    if (!(await getNotificationsEnabled())) return;

    // Versão web (PWA): Web Push, só se a pessoa já permitiu neste navegador.
    if (Platform.OS === "web") {
      await syncWebPush(webPushApi);
      return;
    }

    const token = await registerForPushNotificationsAsync();
    if (!token) return;

    try {
      await apiClient.patch("/businesses/me/push-token", {
        expoPushToken: token,
      });
    } catch (err) {
      // Dono recém-cadastrado ainda não tem estabelecimento (onboarding pendente).
      // Não é erro — o token é registrado de novo quando o negócio existir.
      if (err?.response?.status === 404) return;
      logger.warn("Não foi possível registrar o token de push:", err?.message);
    }
  } catch (err) {
    logger.warn("Push notifications indisponíveis:", err?.message);
  }
}

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isLoading: false,
  error: null,

  async login(email, password) {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.login({ email, password });

      if (!ALLOWED_ROLES.includes(response.role)) {
        set({
          isLoading: false,
          error: "Esta conta não tem acesso a este app. Use o app do cliente.",
        });
        return { success: false };
      }

      await secureStorage.saveSession(response);
      set({
        user: {
          name: response.name,
          email: response.email,
          role: response.role,
          address: response.address,
          emailVerified: response.emailVerified,
          mustChangePassword: !!response.mustChangePassword,
        },
        token: response.token,
        isLoading: false,
      });

      setupPushNotifications();

      return { success: true };
    } catch (err) {
      set({
        isLoading: false,
        error: err.message || "E-mail ou senha inválidos",
      });
      return { success: false };
    }
  },

  async loginWithGoogle() {
    set({ isLoading: true, error: null });
    try {
      // No celular devolve o token; na web a página vai para o Google e volta
      // pelo restoreSession() (consumeGoogleRedirect).
      const google = await signInWithGoogle();

      // Usuário cancelou o popup do Google — não é erro.
      if (!google) {
        set({ isLoading: false });
        return { success: false, cancelled: true };
      }

      return await get().completeGoogleLogin(google.idToken);
    } catch (err) {
      set({
        isLoading: false,
        error: err.message || "Não foi possível entrar com o Google.",
      });
      return { success: false };
    }
  },

  // Troca o ID token do Google pela sessão do Glowly (celular e web).
  async completeGoogleLogin(idToken) {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.loginWithGoogle({ idToken });

      if (!ALLOWED_ROLES.includes(response.role)) {
        set({
          isLoading: false,
          error: "Esta conta não tem acesso a este app. Use o app do cliente.",
        });
        return { success: false };
      }

      await secureStorage.saveSession(response);
      set({
        user: {
          name: response.name,
          email: response.email,
          role: response.role,
          address: response.address,
          emailVerified: response.emailVerified,
          mustChangePassword: !!response.mustChangePassword,
        },
        token: response.token,
        isLoading: false,
      });

      setupPushNotifications();

      return { success: true };
    } catch (err) {
      set({
        isLoading: false,
        error: err.message || "Não foi possível entrar com o Google.",
      });
      return { success: false };
    }
  },

  async registerBusinessOwner({ name, email, phone, password, acceptedTerms, captchaToken }) {
    set({ isLoading: true, error: null });
    try {
      const response = await authApi.registerBusinessOwner({
        name,
        email,
        phone,
        password,
        acceptedTerms,
        captchaToken,
      });

      await secureStorage.saveSession(response);
      set({
        user: {
          name: response.name,
          email: response.email,
          role: response.role,
          address: response.address,
          emailVerified: response.emailVerified,
          mustChangePassword: !!response.mustChangePassword,
        },
        token: response.token,
        isLoading: false,
      });

      setupPushNotifications();

      return { success: true };
    } catch (err) {
      set({
        isLoading: false,
        error: err.message || "Não foi possível criar a conta",
      });
      return { success: false };
    }
  },

  async verifyEmail(code) {
    await authApi.verifyEmail({ code });
    set((state) => ({
      user: state.user ? { ...state.user, emailVerified: true } : state.user,
    }));
  },

  async resendVerification() {
    await authApi.resendVerification();
  },

  // Funcionário entrou com a senha criada pelo dono: troca agora e libera o app.
  async changeTemporaryPassword(currentPassword, newPassword) {
    await authApi.changePassword({ currentPassword, newPassword });
    set((state) => ({
      user: state.user ? { ...state.user, mustChangePassword: false } : state.user,
    }));
  },

  // O servidor recusou uma chamada porque a senha ainda é temporária (ex.: sessão antiga).
  requirePasswordChange() {
    set((state) => ({
      user: state.user ? { ...state.user, mustChangePassword: true } : state.user,
    }));
  },

  async logout() {
    // Web: este navegador para de receber os avisos da conta que está saindo.
    if (Platform.OS === "web") await disableWebPush(webPushApi);
    // Invalida o token de renovação no servidor (sem internet, só limpa local).
    const refreshToken = await secureStorage.getRefreshToken();
    if (refreshToken) {
      await apiClient.post("/auth/logout", { refreshToken }).catch(() => {});
    }
    await secureStorage.removeToken();
    set({ user: null, token: null });
  },

  async deleteAccount(password) {
    await authApi.deleteAccount({ password });
    await secureStorage.removeToken();
    set({ user: null, token: null });
  },

  async restoreSession() {
    // Web: voltando da tela de login do Google (ver googleSignIn.web.js).
    const googleRedirect = consumeGoogleRedirect();
    if (googleRedirect?.idToken) {
      const result = await get().completeGoogleLogin(googleRedirect.idToken);
      if (result.success) return get().token;
    } else if (googleRedirect?.error) {
      set({ error: googleRedirect.error });
    }

    const token = await secureStorage.getToken();
    if (!token) return null;

    set({ token, isLoading: true });

    try {
      // Se o token de acesso venceu, o apiClient renova sozinho com o de renovação.
      const me = await getMeWithRetry();

      if (!ALLOWED_ROLES.includes(me.role)) {
        await secureStorage.removeToken();
        set({ token: null, user: null, isLoading: false });
        return null;
      }

      // Pode ter sido renovado durante o getMe: usa o token atual.
      const currentToken = (await secureStorage.getToken()) || token;
      set({
        user: {
          name: me.name,
          email: me.email,
          role: me.role,
          address: me.address,
          emailVerified: me.emailVerified,
          mustChangePassword: !!me.mustChangePassword,
        },
        token: currentToken,
        isLoading: false,
      });

      setupPushNotifications();

      return currentToken;
    } catch (err) {
      // Só apaga a sessão se o servidor recusou (token de renovação vencido/revogado).
      // Sem internet ou servidor acordando: mantém salvo e tenta de novo na próxima abertura.
      const rejected = err?.authFailed || err?.response?.status === 401;
      if (rejected) {
        await secureStorage.removeToken();
      }
      set({ token: null, user: null, isLoading: false });
      return null;
    }
  },
}));

// Abertura do app: tenta de novo uma vez se for falha de rede (ex.: servidor acordando).
async function getMeWithRetry() {
  try {
    return await authApi.getMe();
  } catch (err) {
    if (err?.response || err?.authFailed) throw err;
    await new Promise((resolve) => setTimeout(resolve, 3000));
    return authApi.getMe();
  }
}