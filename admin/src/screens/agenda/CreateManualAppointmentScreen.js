import { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Clock, Scissors, UserRound, X } from "lucide-react-native";
import dayjs from "dayjs";

import { useBusinessStore } from "../../store/businessStore";
import { useIsOwner, useMyEmployeeId } from "../../hooks/useRole";
import { useContentTopPadding } from "../../hooks/useContentTopPadding";
import { appointmentApi } from "../../api/appointmentApi";
import { serviceApi } from "../../api/serviceApi";
import { getEmployees } from "../../api/employeeApi";
import { toIso } from "../../api/scheduleApi";
import { formatPhone } from "../../utils/phone";
import Button from "../../components/ui/Button";
import Field from "../../components/ui/Field";
import OptionCard from "../../components/ui/OptionCard";
import Skeleton from "../../components/ui/Skeleton";
import DayStrip from "../../components/schedule/DayStrip";
import TimeStepper, { minutesToTime, timeToMinutes } from "../../components/ui/TimeStepper";

/**
 * Novo agendamento marcado pelo próprio estabelecimento — para um cliente que não tem
 * conta no app (veio no balcão, ligou, mandou WhatsApp...). Só o nome é obrigatório.
 *
 * Dono: escolhe qualquer profissional. Funcionário: marca só na própria agenda.
 * Já nasce confirmado. Pode ser fora do expediente (encaixe), mas não pode bater com
 * outro horário do profissional, folga ou bloqueio — o backend confere.
 */

function money(value) {
  return `R$ ${Number(value || 0).toFixed(2).replace(".", ",")}`;
}

// Próximo horário "redondo" (de 15 em 15 min) a partir de agora.
function nextSlot() {
  const now = dayjs();
  const minutes = now.hour() * 60 + now.minute();
  return minutesToTime(Math.ceil((minutes + 1) / 15) * 15);
}

function SectionLabel({ children }) {
  return (
    <Text className="mb-2 mt-6 text-[12px] font-medium uppercase tracking-wide text-gray-400">
      {children}
    </Text>
  );
}

export default function CreateManualAppointmentScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const topPad = useContentTopPadding(10);
  const businessId = useBusinessStore((s) => s.status?.id);
  const isOwner = useIsOwner();
  const myEmployeeId = useMyEmployeeId();

  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(dayjs().format("YYYY-MM-DD"));
  const [time, setTime] = useState(nextSlot());
  const [serviceId, setServiceId] = useState(null);
  const [employeeId, setEmployeeId] = useState(isOwner ? null : myEmployeeId);

  const [services, setServices] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!businessId) return;
    let alive = true;
    (async () => {
      try {
        const [svc, emp] = await Promise.all([
          serviceApi.list(businessId).catch(() => []),
          isOwner ? getEmployees(businessId).catch(() => []) : Promise.resolve([]),
        ]);
        if (!alive) return;
        const activeServices = (Array.isArray(svc) ? svc : []).filter((s) => s.active !== false);
        setServices(activeServices);
        if (activeServices.length === 1) setServiceId(activeServices[0].id);

        const list = Array.isArray(emp) ? emp : [];
        setEmployees(list);
        if (isOwner && list.length === 1) setEmployeeId(list[0].id);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [businessId, isOwner]);

  const service = useMemo(() => services.find((s) => s.id === serviceId), [services, serviceId]);
  const endTime = service ? minutesToTime(timeToMinutes(time) + (service.durationMinutes || 0)) : null;

  const nameOk = clientName.trim().length >= 2;
  const canSave = nameOk && !!serviceId && !!employeeId && !saving;

  async function handleSave() {
    if (!canSave || !businessId) return;
    setError(null);
    setSaving(true);
    try {
      await appointmentApi.createManual(businessId, {
        serviceId,
        employeeId,
        startsAt: toIso(date, time),
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim() || null,
        notes: notes.trim() || null,
      });
      // A Agenda recarrega sozinha ao voltar para ela.
      navigation.goBack();
    } catch (err) {
      setError(err?.message || "Não foi possível salvar o agendamento.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      className="flex-1 bg-white"
      style={{ paddingTop: topPad }}
    >
      <View className="flex-row items-center px-5">
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          className="mr-3 h-9 w-9 items-center justify-center rounded-full bg-gray-100"
          accessibilityLabel="Fechar"
        >
          <X size={20} color="#111827" strokeWidth={2.2} />
        </TouchableOpacity>
        <Text className="text-2xl font-bold text-[#111827]">Novo agendamento</Text>
      </View>
      <Text className="mt-2 px-5 text-[13px] leading-5 text-gray-500">
        Para o cliente que veio no balcão, ligou ou mandou mensagem. Não precisa ter conta no
        app — só o nome.
      </Text>

      <ScrollView
        className="flex-1 px-5"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 24 }}
      >
        {/* CLIENTE */}
        <SectionLabel>Cliente</SectionLabel>
        <Field
          label="Nome do cliente"
          value={clientName}
          onChangeText={(v) => setClientName(v.slice(0, 100))}
          placeholder="Ex.: João"
          autoCapitalize="words"
          maxLength={100}
          style={{ marginTop: 8 }}
        />
        <Field
          label="Telefone (opcional)"
          value={clientPhone}
          onChangeText={(v) => setClientPhone(formatPhone(v))}
          placeholder="(11) 91234-5678"
          keyboardType="phone-pad"
          maxLength={16}
        />

        {/* SERVIÇO */}
        <SectionLabel>Serviço</SectionLabel>
        {loading ? (
          <>
            <Skeleton height={64} radius={16} style={{ marginBottom: 12 }} />
            <Skeleton height={64} radius={16} />
          </>
        ) : services.length === 0 ? (
          <Text className="rounded-2xl bg-gray-50 p-4 text-[13px] text-gray-500">
            Nenhum serviço cadastrado. Cadastre em Perfil → Configurações → Serviços.
          </Text>
        ) : (
          services.map((s) => (
            <OptionCard
              key={s.id}
              title={s.name}
              description={`${s.durationMinutes} min · ${money(s.price)}`}
              selected={serviceId === s.id}
              onPress={() => setServiceId(s.id)}
              control="radio"
              icon={
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-gray-100">
                  <Scissors size={16} color="#6B7280" strokeWidth={2} />
                </View>
              }
            />
          ))
        )}

        {/* PROFISSIONAL (só o dono escolhe) */}
        {isOwner ? (
          <>
            <SectionLabel>Quem vai atender</SectionLabel>
            {loading ? (
              <Skeleton height={64} radius={16} />
            ) : employees.length === 0 ? (
              <Text className="rounded-2xl bg-gray-50 p-4 text-[13px] text-gray-500">
                Nenhum profissional cadastrado. Cadastre a equipe na aba Funcionários.
              </Text>
            ) : (
              employees.map((e) => (
                <OptionCard
                  key={e.id}
                  title={e.name}
                  description={e.specialty || null}
                  selected={employeeId === e.id}
                  onPress={() => setEmployeeId(e.id)}
                  control="radio"
                  icon={
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-gray-100">
                      <UserRound size={18} color="#6B7280" strokeWidth={1.8} />
                    </View>
                  }
                />
              ))
            )}
          </>
        ) : null}

        {/* DIA E HORÁRIO */}
        <SectionLabel>Dia</SectionLabel>
        <DayStrip value={date} onChange={setDate} />

        <SectionLabel>Horário</SectionLabel>
        <View className="flex-row" style={{ gap: 12 }}>
          <TimeStepper label="Início" value={time} onChange={setTime} />
        </View>
        {endTime ? (
          <View className="mt-3 flex-row items-center">
            <Clock size={13} color="#9CA3AF" strokeWidth={2} />
            <Text className="ml-1.5 text-[12px] text-gray-500">
              Termina às {endTime} ({service.durationMinutes} min)
            </Text>
          </View>
        ) : null}

        {/* OBSERVAÇÃO */}
        <SectionLabel>Observação</SectionLabel>
        <Field
          label="Observação (opcional)"
          value={notes}
          onChangeText={(v) => setNotes(v.slice(0, 500))}
          placeholder="Ex.: prefere máquina 2 dos lados"
          multiline
          maxLength={500}
          style={{ marginTop: 8 }}
        />

        {error ? <Text className="mt-4 text-[13px] text-red-600">{error}</Text> : null}
      </ScrollView>

      <View
        className="flex-row border-t border-gray-100 px-5 pt-4"
        style={{ gap: 12, paddingBottom: Math.max(insets.bottom, 16) + 8 }}
      >
        <View className="flex-1">
          <Button title="Cancelar" variant="outline" onPress={() => navigation.goBack()} />
        </View>
        <View className="flex-1">
          <Button title="Agendar" onPress={handleSave} loading={saving} disabled={!canSave} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
