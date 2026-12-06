import { useEffect } from "react";
import { AppState, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { EyeOff } from "lucide-react-native";

import { useBusinessStore } from "../store/businessStore";
import { navigationRef } from "../navigation/navigationRef";
import { isProfileBannerVisible } from "../utils/topBanners";

/** Abre o Perfil com a lista "Complete o cadastro" já aberta. */
export function openProfileChecklist() {
  if (!navigationRef.isReady()) return;
  navigationRef.navigate("Perfil", {
    screen: "ProfileHome",
    // Valor novo a cada toque, para abrir a lista mesmo se o Perfil já estiver aberto.
    params: { openChecklist: Date.now() },
  });
}

/**
 * Faixa no topo enquanto o perfil não tem as 6 etapas: sem elas o estabelecimento não
 * aparece para os clientes. "Completar" leva direto para a lista de etapas no Perfil.
 *
 * belowOtherBanner: true quando o SubscriptionBanner já está em cima (ele ocupa a área
 * da barra de status).
 */
export default function ProfileIncompleteBanner({ belowOtherBanner = false }) {
  const insets = useSafeAreaInsets();
  const status = useBusinessStore((s) => s.status);
  const fetchStatus = useBusinessStore((s) => s.fetchStatus);
  const visible = isProfileBannerVisible(status);

  // Voltou para o app (pode ter completado algo em outro aparelho): confere de novo.
  useEffect(() => {
    if (!visible) return undefined;
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") fetchStatus().catch(() => {});
    });
    return () => sub.remove();
  }, [visible, fetchStatus]);

  if (!visible) return null;

  return (
    <View
      style={{
        paddingTop: belowOtherBanner ? 8 : insets.top + 6,
        paddingBottom: 8,
        backgroundColor: "#fffbeb",
        borderBottomWidth: 1,
        borderBottomColor: "#fde68a",
      }}
      className="flex-row items-center px-4"
    >
      <EyeOff size={15} color="#b45309" strokeWidth={2} />

      <View className="ml-2 flex-1">
        <Text numberOfLines={1} style={{ color: "#78350f" }} className="text-[13px] font-semibold">
          Seu perfil está oculto para clientes
        </Text>
        <Text numberOfLines={1} style={{ color: "#92400e" }} className="text-[11px]">
          Complete as 6 etapas para aparecer.
        </Text>
      </View>

      <TouchableOpacity
        onPress={openProfileChecklist}
        activeOpacity={0.8}
        accessibilityRole="button"
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        className="ml-3 rounded-full bg-[#111827] px-3.5 py-1.5"
      >
        <Text className="text-[12px] font-semibold text-white">Completar</Text>
      </TouchableOpacity>
    </View>
  );
}
