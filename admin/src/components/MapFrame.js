import { WebView } from "react-native-webview";

/**
 * Desenha a página do mapa (mapHtml) no celular, dentro de um WebView.
 * A versão do navegador (PWA) está em MapFrame.web.js e desenha o mapa direto na página.
 *
 * onStatus("loading" | "ready" | "error")
 */
export default function MapFrame({ html, onStatus }) {
  return (
    <WebView
      source={{ html }}
      originWhitelist={["about:*", "data:*"]}
      javaScriptEnabled
      domStorageEnabled
      scrollEnabled={false}
      bounces={false}
      overScrollMode="never"
      pointerEvents="none"
      setSupportMultipleWindows={false}
      style={{ flex: 1, backgroundColor: "#F3F4F6" }}
      onLoadStart={() => onStatus("loading")}
      onMessage={(e) => {
        const msg = e.nativeEvent.data;
        if (msg === "loaded") onStatus("ready");
        else if (msg === "error") onStatus("error");
      }}
      onError={() => onStatus("error")}
      onHttpError={() => onStatus("error")}
      // Nada de navegar pra fora do mapa (ex.: toque em algum link da página).
      onShouldStartLoadWithRequest={(req) => /^(about:|data:)/i.test(req.url)}
    />
  );
}
