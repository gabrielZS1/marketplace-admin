import "./global.css";
// Precisa vir antes de qualquer tela: faz o className funcionar em Animated.View.
import "./src/utils/nativewindSetup";
import { useState } from "react";
import { View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import ErrorBoundary from "./src/components/ErrorBoundary";
import IntroSplash from "./src/components/IntroSplash";
import InstallAppPrompt from "./src/components/InstallAppPrompt";
import RootNavigator from "./src/navigation/RootNavigator";
import { setupErrorHandlers } from "./src/utils/setupErrorHandlers";
import { installWebAlert } from "./src/utils/webAlert";
import { configureGoogleSignIn } from "./src/services/googleSignIn";
import { initMonitoring } from "./src/services/monitoring";

// Relatório de falhas: só liga em produção e com EXPO_PUBLIC_SENTRY_DSN configurado.
initMonitoring();
setupErrorHandlers();
installWebAlert();
configureGoogleSignIn();

export default function App() {
  const [bootReady, setBootReady] = useState(false);
  const [showIntro, setShowIntro] = useState(true);

  return (
    <SafeAreaProvider>
      <StatusBar style={showIntro ? "light" : "dark"} />
      <View style={{ flex: 1 }}>
        <ErrorBoundary>
          <RootNavigator onBootReady={() => setBootReady(true)} />
        </ErrorBoundary>
        {showIntro ? (
          <IntroSplash ready={bootReady} onFinish={() => setShowIntro(false)} />
        ) : (
          // Versão web (PWA): convite para instalar na tela de início.
          <InstallAppPrompt />
        )}
      </View>
    </SafeAreaProvider>
  );
}
