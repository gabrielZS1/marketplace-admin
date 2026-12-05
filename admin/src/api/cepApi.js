import logger from "../utils/logger";

// CEP pelos Correios (ViaCEP — gratuito, sem chave, libera CORS para o PWA).
// O CEP que vem do mapa (OpenStreetMap) muitas vezes é o genérico da região ou de
// outra rua; o ViaCEP tem a base oficial.

const BASE_URL = "https://viacep.com.br/ws";
const TIMEOUT_MS = 8000;

async function getJson(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) return null;
    return await response.json();
  } catch (err) {
    logger.warn("ViaCEP indisponível:", err?.message);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function formatCep(value) {
  const digits = String(value || "").replace(/\D/g, "").slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
}

/**
 * Classifica o "complemento" de um CEP do ViaCEP:
 *  - faixa:  "até 610 - lado par", "de 611/612 ao fim", "de 1001 a 1499 - lado ímpar"
 *  - prédio: "1374 12 Andar", "352" (CEP próprio de um número só)
 *  - geral:  vazio ou outro texto (vale para a rua toda)
 */
function classify(complemento) {
  const text = String(complemento || "").toLowerCase().trim();
  const side = /lado par/.test(text) ? 0 : /lado [ií]mpar/.test(text) ? 1 : null;
  const first = (s) => Number(String(s).split("/")[0]);
  const last = (s) => Number(String(s).split("/").pop());

  let m;
  if ((m = text.match(/^at[ée] ([\d/]+)/))) return { kind: "range", min: 0, max: last(m[1]), side };
  if ((m = text.match(/^de ([\d/]+) ao fim/))) return { kind: "range", min: first(m[1]), max: Infinity, side };
  if ((m = text.match(/^de ([\d/]+) a ([\d/]+)/))) return { kind: "range", min: first(m[1]), max: last(m[2]), side };
  if ((m = text.match(/^(\d+)\b/))) return { kind: "building", number: Number(m[1]) };
  return { kind: "general" };
}

function inRange(info, n) {
  if (n < info.min || n > info.max) return false;
  return info.side === null || n % 2 === info.side;
}

function normalize(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Escolhe o CEP certo entre os vários que uma rua pode ter.
 * Devolve null quando não dá pra saber (melhor pedir pro dono conferir do que chutar).
 */
export function pickCep(candidates, { number, neighborhood } = {}) {
  if (!candidates?.length) return null;

  const items = candidates.map((c) => ({ c, info: classify(c.complemento) }));
  const general = items.filter((i) => i.info.kind === "general");
  const ranges = items.filter((i) => i.info.kind === "range");
  const n = parseInt(String(number || ""), 10);

  let list;
  if (Number.isFinite(n)) {
    const building = items.filter((i) => i.info.kind === "building" && i.info.number === n);
    const range = ranges.filter((i) => inRange(i.info, n));
    list = building.length ? building : range.length ? range : general;
  } else {
    // Sem número: só o que vale para a rua toda ou para uma faixa (nunca um prédio).
    list = [...general, ...ranges];
  }
  if (!list.length) return null;

  if (neighborhood) {
    const target = normalize(neighborhood);
    const sameBairro = list.filter((i) => normalize(i.c.bairro) === target);
    if (sameBairro.length) list = sameBairro;
  }

  // Sobrou mais de um CEP diferente: é ambíguo, o dono confere.
  const unique = new Set(list.map((i) => i.c.cep));
  return { ...list[0].c, ambiguous: unique.size > 1 };
}

export const cepApi = {
  /** Todos os CEPs de uma rua (pode ser vários, por faixa de número). */
  async findByStreet({ state, city, street }) {
    if (!state || !city || !street) return [];
    // ViaCEP exige pelo menos 3 letras na cidade e na rua.
    if (city.trim().length < 3 || street.trim().length < 3) return [];
    const url = `${BASE_URL}/${encodeURIComponent(state.trim())}/${encodeURIComponent(
      city.trim()
    )}/${encodeURIComponent(street.trim())}/json/`;
    const data = await getJson(url);
    return Array.isArray(data) ? data : [];
  },

  /** Endereço de um CEP (rua, bairro, cidade, UF). null se não existir. */
  async lookup(cep) {
    const digits = String(cep || "").replace(/\D/g, "");
    if (digits.length !== 8) return null;
    const data = await getJson(`${BASE_URL}/${digits}/json/`);
    if (!data || data.erro) return null;
    return data;
  },
};
