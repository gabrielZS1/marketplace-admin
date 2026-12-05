import { Animated } from "react-native";
import { cssInterop } from "nativewind";

// O NativeWind só converte `className` em estilo nos componentes que conhece (View, Text...).
// Os componentes animados (Animated.View, Animated.Text) ficam de fora por padrão — aí o
// className é ignorado: os modais animados ficavam sem fundo, sem cantos arredondados e sem
// largura máxima ("estourando" a tela no iPhone).
//
// Registrando aqui (uma vez, na abertura do app), className e style animado funcionam juntos.
cssInterop(Animated.View, { className: "style" });
cssInterop(Animated.Text, { className: "style" });
cssInterop(Animated.ScrollView, { className: "style" });
