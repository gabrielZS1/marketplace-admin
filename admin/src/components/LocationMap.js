import { useMemo, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { MapPin } from "lucide-react-native";
import { buildMapHtml } from "./mapHtml";
import MapFrame from "./MapFrame";

/**
 * Mapa gratuito e sem chave de API: MapLibre GL + OpenFreeMap dentro de um WebView.
 * Funciona igual no iOS e no Android (não depende de Apple Maps nem Google Maps).
 *
 * O mapa fica centralizado na coordenada e o pino é desenhado por cima, em React Native.
 *  - Padrão: só visualização (sem gestos).
 *  - editable: o dono arrasta/aproxima o mapa e o pino, fixo no centro, marca o ponto.
 *    A cada parada onCenterChange({ latitude, longitude }) recebe o novo ponto.
 *    Passe sempre a coordenada INICIAL em latitude/longitude (o mapa é recriado
 *    quando ela muda).
 */

const ZOOM = 16;

export default function LocationMap({
  latitude,
  longitude,
  height,
  showPin = true,
  editable = false,
  onCenterChange,
}) {
  const [status, setStatus] = useState("loading"); // loading | ready | error

  const hasCoords =
    typeof latitude === "number" &&
    typeof longitude === "number" &&
    !Number.isNaN(latitude) &&
    !Number.isNaN(longitude);

  const html = useMemo(
    () => (hasCoords ? buildMapHtml(latitude, longitude, ZOOM, { interactive: editable }) : null),
    [hasCoords, latitude, longitude, editable]
  );

  return (
    <View
      style={height ? { height } : { flex: 1 }}
      className="overflow-hidden rounded-2xl bg-gray-100"
    >
      {hasCoords ? (
        <>
          {/* key: ao trocar de endereço o mapa é recriado já na nova coordenada */}
          <MapFrame
            key={`${latitude},${longitude}`}
            html={html}
            latitude={latitude}
            longitude={longitude}
            zoom={ZOOM}
            onStatus={setStatus}
            interactive={editable}
            onCenterChange={onCenterChange}
          />

          {status === "loading" ? (
            <View
              pointerEvents="none"
              className="absolute inset-0 items-center justify-center bg-gray-100"
            >
              <ActivityIndicator color="#9CA3AF" />
            </View>
          ) : null}

          {status === "error" ? (
            <View className="absolute inset-0 items-center justify-center bg-gray-100 px-6">
              <MapPin size={26} color="#9ca3af" strokeWidth={1.5} />
              <Text className="mt-1 text-center text-xs text-gray-400">
                Não foi possível carregar o mapa. Verifique sua conexão.
              </Text>
            </View>
          ) : null}

          {showPin && status === "ready" ? (
            <View
              pointerEvents="none"
              className="absolute inset-0 items-center justify-center"
            >
              {/* A ponta do ícone (≈ 92% da altura) cai exatamente no centro do mapa. */}
              <View className="items-center" style={{ marginTop: -32 }}>
                <MapPin size={38} color="#111827" fill="#111827" strokeWidth={1.5} />
              </View>
            </View>
          ) : null}

          {editable && status === "ready" ? (
            <View pointerEvents="none" className="absolute left-0 right-0 top-3 items-center">
              <View className="rounded-full bg-[#111827]/85 px-3 py-1.5">
                <Text className="text-[12px] font-medium text-white">
                  Arraste o mapa para ajustar o pino
                </Text>
              </View>
            </View>
          ) : null}

          {status === "ready" ? (
            <Text className="absolute bottom-1 right-2 rounded bg-white/70 px-1 text-[9px] text-gray-600">
              © OpenFreeMap · OpenMapTiles · OpenStreetMap
            </Text>
          ) : null}
        </>
      ) : (
        <View className="flex-1 items-center justify-center">
          <MapPin size={26} color="#9ca3af" strokeWidth={1.5} />
          <Text className="mt-1 text-xs text-gray-400">Localização não definida</Text>
        </View>
      )}
    </View>
  );
}
