import { Text, TouchableOpacity, View } from "react-native";
import {
  Briefcase,
  Clock,
  EyeOff,
  MapPin,
  Scissors,
  Store,
  Users,
} from "lucide-react-native";

import OnboardingScreen from "../../components/onboarding/OnboardingScreen";
import Button from "../../components/ui/Button";
import { useAuthStore } from "../../store/authStore";
import { useBusinessStore } from "../../store/businessStore";

/**
 * Aviso antes do cadastro do estabelecimento.
 *
 * Só aparece para quem ainda não concluiu o cadastro: o RootNavigator só mostra o
 * OnboardingStack (que começa aqui) enquanto onboardingCompleted for false. Depois de
 * concluído, o dono nunca mais passa por esta tela.
 *
 * A regra é a mesma do backend: a lista de estabelecimentos do app do cliente só traz
 * quem está ativo e com o cadastro concluído (onboarding_completed = true).
 */

const STEPS = [
  { Icon: Briefcase, label: "Ramo do seu negócio" },
  { Icon: Store, label: "Nome e contato" },
  { Icon: MapPin, label: "Endereço ou onde você atende" },
  { Icon: Users, label: "Tamanho da equipe" },
  { Icon: Clock, label: "Horário de funcionamento" },
  { Icon: Scissors, label: "Pelo menos 1 serviço" },
];

export default function OnboardingNoticeScreen({ navigation }) {
  const logout = useAuthStore((state) => state.logout);
  // Já existe um estabelecimento começado? Então é "continuar", não "começar".
  const started = !!useBusinessStore((state) => state.status);

  return (
    <OnboardingScreen
      navigation={navigation}
      title="Seu estabelecimento ainda não aparece para os clientes"
      subtitle="Ele só fica visível no app Glowly depois que você concluir o cadastro. Leva poucos minutos."
      scroll
      footer={
        <View>
          <Button
            title={started ? "Continuar cadastro" : "Começar cadastro"}
            onPress={() => navigation.navigate("Category")}
          />
          <TouchableOpacity
            onPress={() => logout()}
            className="mt-2 h-11 items-center justify-center"
            accessibilityRole="button"
          >
            <Text className="text-[14px] font-medium text-gray-500">Sair da conta</Text>
          </TouchableOpacity>
        </View>
      }
    >
      <View className="flex-row items-center rounded-2xl bg-amber-50 px-4 py-4">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-amber-100">
          <EyeOff size={18} color="#B45309" strokeWidth={2.2} />
        </View>
        <Text className="ml-3 flex-1 text-[13px] leading-5 text-amber-900">
          Enquanto o cadastro não estiver completo, ninguém encontra o seu estabelecimento
          na busca nem consegue agendar com você.
        </Text>
      </View>

      <Text className="mb-3 mt-7 text-[12px] font-semibold uppercase tracking-wide text-gray-400">
        O que vamos preencher
      </Text>

      {STEPS.map(({ Icon, label }, index) => (
        <View
          key={label}
          className={`flex-row items-center py-3 ${
            index === STEPS.length - 1 ? "" : "border-b border-gray-100"
          }`}
        >
          <View className="h-9 w-9 items-center justify-center rounded-xl bg-gray-100">
            <Icon size={16} color="#374151" strokeWidth={2} />
          </View>
          <Text className="ml-3 flex-1 text-[15px] text-[#111827]">{label}</Text>
        </View>
      ))}

      <Text className="mt-6 text-[12px] leading-5 text-gray-400">
        Pode sair e continuar depois quando quiser. Ao concluir, o estabelecimento aparece
        para os clientes na hora.
      </Text>
    </OnboardingScreen>
  );
}
