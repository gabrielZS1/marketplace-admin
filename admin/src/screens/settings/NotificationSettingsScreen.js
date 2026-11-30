import { useEffect, useState } from "react";
import { Platform, Text, TouchableOpacity, View } from "react-native";
import { Bell } from "lucide-react-native";

import Screen from "../../components/ui/Screen";
import Toggle from "../../components/ui/Toggle";
import Skeleton from "../../components/ui/Skeleton";
import { openInstallGuide } from "../../components/InstallAppPrompt";
import {
  getNotificationsEnabled,
  setNotificationsEnabled,
} from "../../utils/notificationPref";
import { registerForPushNotificationsAsync } from "../../../pushNotifications";
import { apiClient } from "../../api/client";
import { webPushApi } from "../../api/webPushApi";
import {
  disableWebPush,
  enableWebPush,
  isWebPushActive,
  webPushSupport,
} from "../../services/webPush";

const IS_WEB = Platform.OS === "web";

export default function NotificationSettingsScreen({ navigation }) {
  const [enabled, setEnabled] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const support = IS_WEB ? webPushSupport() : "supported";

  useEffect(() => {
    (async () => {
      const pref = await getNotificationsEnabled();
      // Na web, "ligado" = este navegador está mesmo inscrito para receber.
      setEnabled(IS_WEB ? pref && (await isWebPushActive()) : pref);
      setLoaded(true);
    })();
  }, []);

  async function toggleWeb(next) {
    setBusy(true);
    setMessage(null);
    try {
      if (next) {
        await enableWebPush(webPushApi);
        await setNotificationsEnabled(true);
        setEnabled(true);
      } else {
        await disableWebPush(webPushApi);
        await setNotificationsEnabled(false);
        setEnabled(false);
      }
    } catch (err) {
      setEnabled(false);
      setMessage(err?.message || "Não foi possível ativar os avisos.");
    } finally {
      setBusy(false);
    }
  }

  async function toggle(next) {
    if (IS_WEB) return toggleWeb(next);

    setEnabled(next);
    await setNotificationsEnabled(next);
    if (next) {
      // religa: registra o token de novo neste aparelho
      try {
        const token = await registerForPushNotificationsAsync();
        if (token) {
          await apiClient.patch("/businesses/me/push-token", { expoPushToken: token });
        }
      } catch {
        // ignore
      }
    }
  }

  const showToggle = !IS_WEB || support === "supported";

  return (
    <Screen navigation={navigation} title="Notificações">
      <View className="flex-row items-center rounded-2xl border border-gray-200 px-4 py-4">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
          <Bell size={18} color="#374151" strokeWidth={2} />
        </View>
        <View className="ml-3 flex-1 pr-3">
          <Text className="text-[15px] font-semibold text-[#111827]">
            {IS_WEB ? "Avisos neste navegador" : "Avisos neste aparelho"}
          </Text>
          <Text className="mt-0.5 text-[12px] leading-4 text-gray-400">
            Receber um aviso quando um cliente fizer um novo agendamento.
          </Text>
        </View>
        {!showToggle ? null : loaded && !busy ? (
          <Toggle value={enabled} onValueChange={toggle} />
        ) : (
          <Skeleton width={48} height={28} radius={999} />
        )}
      </View>

      {message ? (
        <Text className="mt-3 text-[12px] leading-4 text-red-600">{message}</Text>
      ) : null}

      {IS_WEB && support === "needs-install" ? (
        <View className="mt-4 rounded-2xl bg-gray-50 p-4">
          <Text className="text-[13px] leading-5 text-[#374151]">
            No iPhone, os avisos chegam só com o app instalado na tela de início.
          </Text>
          <TouchableOpacity
            onPress={openInstallGuide}
            className="mt-3 self-start rounded-xl bg-[#111827] px-4 py-2.5"
          >
            <Text className="text-[13px] font-semibold text-white">Ver como instalar</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {IS_WEB && support === "unsupported" ? (
        <Text className="mt-4 text-[12px] leading-4 text-gray-500">
          Este navegador não recebe notificações. Use o Chrome, Edge, Firefox ou o Safari
          (com o app instalado na tela de início).
        </Text>
      ) : null}

      <Text className="mt-4 text-[12px] leading-4 text-gray-400">
        {IS_WEB
          ? "Vale só para este navegador. Se usar o Glowly Business em outro aparelho, ative lá também."
          : "Vale só para este celular. Se você usar o app em outro aparelho, ajuste a preferência lá também. Pode levar alguns minutos para parar de receber."}
      </Text>
    </Screen>
  );
}
