import { Platform, Share } from "react-native";
import { notify } from "./notify";

// Página pública do estabelecimento no app do cliente. Quem abre o link cai direto
// nela (e, sem conta, faz login antes) — ver sharedLink.js no app do cliente.
const CLIENT_APP_URL = "https://glowly-client.vercel.app";

export function businessPublicUrl(businessId) {
  return `${CLIENT_APP_URL}/estabelecimento/${businessId}`;
}

/**
 * Compartilha o link do estabelecimento: menu de compartilhar do celular quando
 * existe; senão copia o link (e avisa).
 */
export async function shareBusiness({ id, name }) {
  const url = businessPublicUrl(id);
  const text = name ? `Agende em ${name} pelo Glowly` : "Agende pelo Glowly";

  if (Platform.OS !== "web") {
    await Share.share({ message: `${text}: ${url}`, url, title: name });
    return;
  }

  if (navigator.share) {
    try {
      await navigator.share({ title: name, text, url });
      return;
    } catch (err) {
      if (err?.name === "AbortError") return; // fechou o menu
    }
  }
  try {
    await navigator.clipboard.writeText(url);
    notify("Link copiado", "Cole o link numa conversa ou nas suas redes para divulgar seu perfil.");
  } catch {
    notify("Link do seu perfil", url);
  }
}
