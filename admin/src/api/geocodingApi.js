import axios from "axios";
import logger from "../utils/logger";

const nominatimClient = axios.create({
  baseURL: "https://nominatim.openstreetmap.org",
  headers: {
    "Accept-Language": "pt-BR",
    "User-Agent": "GlowlyApp/1.0",
  },
});

const STATE_ABBREVIATIONS = {
  Acre: "AC",
  Alagoas: "AL",
  Amapá: "AP",
  Amazonas: "AM",
  Bahia: "BA",
  Ceará: "CE",
  "Distrito Federal": "DF",
  "Espírito Santo": "ES",
  Goiás: "GO",
  Maranhão: "MA",
  "Mato Grosso": "MT",
  "Mato Grosso do Sul": "MS",
  Pará: "PA",
  Paraíba: "PB",
  Paraná: "PR",
  Pernambuco: "PE",
  Piauí: "PI",
  "Rio de Janeiro": "RJ",
  "Rio Grande do Norte": "RN",
  "Rio Grande do Sul": "RS",
  Rondônia: "RO",
  Roraima: "RR",
  "Santa Catarina": "SC",
  "São Paulo": "SP",
  Sergipe: "SE",
  Tocantins: "TO",
};

export const geocodingApi = {
  async search(query) {
    const cleanQuery = query?.trim();

    if (!cleanQuery || cleanQuery.length < 3) {
      return [];
    }

    try {
      const response = await nominatimClient.get("/search", {
        params: {
          q: cleanQuery,
          format: "json",
          addressdetails: 1,
          countrycodes: "br",
          limit: 6,
        },
      });

      const data = response.data;

      return data.map((item) => {
        const address = item.address || {};

        const city =
          address.city ||
          address.town ||
          address.village ||
          address.municipality ||
          "";

        const state =
          STATE_ABBREVIATIONS[address.state] ||
          address.state_code?.replace("BR-", "") ||
          "";

        // Só o nome da rua (o número o dono digita na próxima tela).
        const street =
          address.road ||
          address.pedestrian ||
          item.display_name.split(",")[0].trim();

        const neighborhood =
          address.suburb ||
          address.neighbourhood ||
          address.quarter ||
          address.city_district ||
          "";

        return {
          id: String(item.place_id),

          title: street,

          subtitle: [neighborhood, [city, state].filter(Boolean).join(" - ")]
            .filter(Boolean)
            .join(", "),

          street,

          neighborhood,

          city,

          state,

          // CEP do mapa: só um chute. A tela de conferência busca o oficial (ViaCEP).
          cep: address.postcode || "",

          latitude: Number(item.lat),

          longitude: Number(item.lon),
        };
      });
    } catch (error) {
      logger.warn("Falha na busca de endereço (Nominatim):", error.response?.status);

      throw new Error(
        "Não foi possível buscar o endereço agora."
      );
    }
  },
};