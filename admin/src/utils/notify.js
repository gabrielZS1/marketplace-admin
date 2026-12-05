import { Alert } from "react-native";

// No navegador o Alert.alert é trocado em installWebAlert() (utils/webAlert.js).

export function notify(title, message) {
  Alert.alert(title, message);
}

/** Pergunta sim/não. Devolve uma Promise<boolean>. */
export function confirmAction(title, message, confirmText = "OK") {
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
        { text: confirmText, style: "destructive", onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}
