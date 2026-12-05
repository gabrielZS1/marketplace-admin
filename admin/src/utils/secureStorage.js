import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";
import AsyncStorage from "@react-native-async-storage/async-storage";

// Sessão do app: token de acesso (curto, ~30 min) + token de renovação (30 dias,
// renovado a cada uso). Com o de renovação o app troca o de acesso sozinho e a pessoa
// não precisa digitar e-mail e senha de novo enquanto usar o app pelo menos 1x por mês.
//
// Celular: Keychain/Keystore (expo-secure-store). Web (PWA): AsyncStorage (localStorage).
const TOKEN_KEY = "marketplace_admin_token";
const REFRESH_KEY = "marketplace_admin_refresh_token";
const isWeb = Platform.OS === "web";

async function setItem(key, value) {
  if (isWeb) await AsyncStorage.setItem(key, value);
  else await SecureStore.setItemAsync(key, value);
}

async function getItem(key) {
  if (isWeb) return AsyncStorage.getItem(key);
  return SecureStore.getItemAsync(key);
}

async function removeItem(key) {
  if (isWeb) await AsyncStorage.removeItem(key);
  else await SecureStore.deleteItemAsync(key);
}

export const secureStorage = {
  /** Guarda a sessão inteira devolvida pelo login/renovação: { token, refreshToken }. */
  async saveSession({ token, refreshToken }) {
    if (token) await setItem(TOKEN_KEY, token);
    if (refreshToken) await setItem(REFRESH_KEY, refreshToken);
  },
  async saveToken(token) {
    await setItem(TOKEN_KEY, token);
  },
  async getToken() {
    return getItem(TOKEN_KEY);
  },
  async getRefreshToken() {
    return getItem(REFRESH_KEY);
  },
  /** Sai da conta neste aparelho: apaga os dois tokens. */
  async removeToken() {
    await removeItem(TOKEN_KEY);
    await removeItem(REFRESH_KEY);
  },
};
