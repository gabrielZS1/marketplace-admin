import { useEffect, useRef } from "react";
import { View } from "react-native";
import Constants from "expo-constants";

/**
 * Versão web (PWA) do CAPTCHA do Cloudflare Turnstile.
 * No celular ele roda num WebView (TurnstileWidget.js); no navegador o script
 * oficial é carregado direto na página.
 *
 * O domínio do PWA precisa estar na lista de domínios do widget no painel da Cloudflare.
 */

const SITE_KEY = Constants.expoConfig?.extra?.turnstileSiteKey ?? "";
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export function isTurnstileConfigured() {
  return !!SITE_KEY;
}

let scriptPromise = null;
function loadScript() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.onload = () => resolve(window.turnstile);
      script.onerror = () => {
        scriptPromise = null;
        reject(new Error("turnstile"));
      };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

export default function TurnstileWidget({ onVerify }) {
  const boxRef = useRef(null);
  const onVerifyRef = useRef(onVerify);
  onVerifyRef.current = onVerify;

  useEffect(() => {
    if (!SITE_KEY) return undefined;
    let widgetId = null;
    let cancelled = false;

    loadScript()
      .then((turnstile) => {
        if (cancelled || !boxRef.current) return;
        widgetId = turnstile.render(boxRef.current, {
          sitekey: SITE_KEY,
          callback: (token) => onVerifyRef.current?.(token),
          "error-callback": () => onVerifyRef.current?.(null),
          "expired-callback": () => onVerifyRef.current?.(null),
          "timeout-callback": () => onVerifyRef.current?.(null),
        });
      })
      .catch(() => onVerifyRef.current?.(null));

    return () => {
      cancelled = true;
      if (widgetId != null) window.turnstile?.remove(widgetId);
    };
  }, []);

  if (!SITE_KEY) return null;

  return (
    <View style={{ minHeight: 70, marginTop: 12, alignItems: "center", justifyContent: "center" }}>
      <div ref={boxRef} />
    </View>
  );
}
