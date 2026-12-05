import { Alert, Platform } from "react-native";

/**
 * No navegador (PWA) o Alert.alert do React Native não faz nada: avisos sumiam e
 * confirmações como "Sair", "Excluir serviço" ou "Remover funcionário" nunca rodavam
 * a ação. Aqui ele passa a usar o alerta/confirmação do próprio navegador:
 *  - 0 ou 1 botão  → window.alert e depois o onPress desse botão (se tiver);
 *  - 2+ botões     → window.confirm: OK roda o botão de ação (o que não é "cancel"),
 *                    Cancelar roda o botão "cancel" (se tiver onPress).
 * Chamar uma vez, ao iniciar o app. No celular não muda nada.
 */
export function installWebAlert() {
  if (Platform.OS !== "web" || typeof window === "undefined") return;

  Alert.alert = (title, message, buttons, options) => {
    const text = [title, message].filter(Boolean).join("\n\n");
    const list = Array.isArray(buttons) ? buttons.filter(Boolean) : [];

    if (list.length <= 1) {
      window.alert(text);
      list[0]?.onPress?.();
      return;
    }

    const cancel = list.find((b) => b.style === "cancel");
    const actions = list.filter((b) => b !== cancel);
    const action = actions[actions.length - 1];

    if (window.confirm(text)) {
      action?.onPress?.();
    } else if (cancel?.onPress) {
      cancel.onPress();
    } else {
      options?.onDismiss?.();
    }
  };
}
