import { useEffect, useRef, useState } from "react";
import { Text, View } from "react-native";
import OnboardingScreen from "../../components/onboarding/OnboardingScreen";
import Field from "../../components/ui/Field";
import Button from "../../components/ui/Button";
import { cepApi, formatCep, pickCep } from "../../api/cepApi";
import { stepIndex, TOTAL_ONBOARDING_STEPS } from "../../theme";

/**
 * Conferência do endereço escolhido na busca.
 *
 * A busca (OpenStreetMap) acerta a rua e o ponto no mapa, mas o CEP dela costuma ser
 * o genérico da região ou de outra rua. Por isso o CEP é buscado nos Correios (ViaCEP)
 * pela rua + número — e, se o dono digitar um CEP, o bairro é completado por ele.
 */
export default function AddressConfirmationScreen({ navigation, route }) {
  const params = route?.params || {};

  const [street, setStreet] = useState(params.street || "");
  const [number, setNumber] = useState(params.number || "");
  const [complement, setComplement] = useState("");
  const [neighborhood, setNeighborhood] = useState(params.neighborhood || "");
  const [city, setCity] = useState(params.city || "");
  const [state, setState] = useState(params.state || "");
  const [cep, setCep] = useState(formatCep(params.cep));
  const [isLoading, setIsLoading] = useState(false);

  // CEPs da rua nos Correios e de onde veio o CEP que está no campo.
  const [candidates, setCandidates] = useState(null); // null = ainda buscando
  const [cepSource, setCepSource] = useState("searching");
  // searching | official | ambiguous | unverified | typed-found | typed-notfound
  const [typedInfo, setTypedInfo] = useState(null);
  const cepTyped = useRef(false);

  // Busca os CEPs da rua (de novo se a rua/cidade/UF forem corrigidas).
  useEffect(() => {
    if (cepTyped.current) return undefined;
    let cancelled = false;
    setCepSource("searching");
    const timer = setTimeout(async () => {
      const list = await cepApi.findByStreet({ state, city, street });
      if (!cancelled) setCandidates(list);
    }, 600);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [street, city, state]);

  // Escolhe o CEP certo pelo número (ruas grandes têm um CEP por faixa).
  useEffect(() => {
    if (cepTyped.current || candidates === null) return;
    const pick = pickCep(candidates, { number, neighborhood: params.neighborhood });
    if (!pick) {
      // Não dá pra saber pelos Correios: volta ao CEP do mapa e pede conferência.
      setCep(formatCep(params.cep));
      setCepSource("unverified");
      return;
    }
    setCep(formatCep(pick.cep));
    if (pick.bairro) setNeighborhood(pick.bairro);
    setCepSource(pick.ambiguous ? "ambiguous" : "official");
  }, [candidates, number]);

  async function handleCepChange(value) {
    const formatted = formatCep(value);
    cepTyped.current = true;
    setCep(formatted);
    setTypedInfo(null);
    if (formatted.length !== 9) {
      setCepSource("unverified");
      return;
    }
    const found = await cepApi.lookup(formatted);
    if (!found) {
      setCepSource("typed-notfound");
      return;
    }
    setCepSource("typed-found");
    setTypedInfo(found);
    if (found.bairro) setNeighborhood(found.bairro);
    if (found.localidade && !city.trim()) setCity(found.localidade);
    if (found.uf && !state.trim()) setState(found.uf);
  }

  const cepHint = {
    searching: "Buscando o CEP nos Correios…",
    official: "CEP dos Correios para este endereço.",
    ambiguous: number.trim()
      ? "Esta rua tem mais de um CEP. Confira se este é o seu."
      : "Esta rua tem mais de um CEP. Digite o número para acertar.",
    unverified: "Não achamos esta rua nos Correios. Confira o CEP.",
    "typed-found": typedInfo
      ? `CEP de ${[typedInfo.logradouro, typedInfo.bairro].filter(Boolean).join(", ")}.`
      : "",
    "typed-notfound": "CEP não encontrado nos Correios. Confira os números.",
  }[cepSource];
  const cepWarning = ["ambiguous", "unverified", "typed-notfound"].includes(cepSource);

  const isValid =
    street.trim().length > 0 &&
    city.trim().length > 0 &&
    cep.replace(/\D/g, "").length === 8;

  async function handleContinue() {
    if (!isValid || isLoading) return;
    try {
      setIsLoading(true);
      navigation.navigate("LocationConfirmation", {
        street: street.trim(),
        number: number.trim(),
        complement: complement.trim(),
        neighborhood: neighborhood.trim(),
        city: city.trim(),
        state: state.trim().toUpperCase(),
        cep,
        latitude: params.latitude,
        longitude: params.longitude,
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <OnboardingScreen
      navigation={navigation}
      step={stepIndex("AddressConfirmation")}
      totalSteps={TOTAL_ONBOARDING_STEPS}
      title="Confira o endereço"
      subtitle="Coloque o número e ajuste o que precisar antes de continuar."
      scroll
      footer={
        <Button
          title="Continuar"
          onPress={handleContinue}
          loading={isLoading}
          disabled={!isValid}
        />
      }
    >
      <View className="flex-row" style={{ gap: 12 }}>
        <View className="flex-1">
          <Field
            label="Rua"
            value={street}
            onChangeText={setStreet}
            placeholder="Nome da rua / avenida"
          />
        </View>
        <View className="w-28">
          <Field
            label="Número"
            value={number}
            onChangeText={(v) => setNumber(v.replace(/[^\dA-Za-z/ -]/g, "").slice(0, 20))}
            placeholder="Nº ou s/n"
          />
        </View>
      </View>
      <Field
        label="Complemento"
        value={complement}
        onChangeText={setComplement}
        placeholder="Sala, andar, referência (opcional)"
      />
      <Field
        label="Bairro"
        value={neighborhood}
        onChangeText={setNeighborhood}
        placeholder="Bairro"
      />

      <View className="flex-row" style={{ gap: 12 }}>
        <View className="flex-1">
          <Field
            label="Cidade"
            value={city}
            onChangeText={setCity}
            placeholder="Cidade"
          />
        </View>
        <View className="w-24">
          <Field
            label="UF"
            value={state}
            onChangeText={setState}
            placeholder="UF"
            autoCapitalize="characters"
            maxLength={2}
          />
        </View>
      </View>

      <Field
        label="CEP"
        value={cep}
        onChangeText={handleCepChange}
        placeholder="00000-000"
        keyboardType="numeric"
        maxLength={9}
      />
      {cepHint ? (
        <Text
          className={`mt-1.5 px-1 text-[12px] ${
            cepWarning ? "text-amber-700" : "text-gray-400"
          }`}
        >
          {cepHint}
        </Text>
      ) : null}

      {!isValid && (
        <Text className="mt-3 text-[12px] text-gray-400">
          Preencha rua, cidade e CEP para continuar.
        </Text>
      )}
    </OnboardingScreen>
  );
}
