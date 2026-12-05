import { Platform } from "react-native";

const MAX_SIDE = 1600; // px — sobra para tela de celular e deixa o arquivo leve
const JPEG_QUALITY = 0.85;

/**
 * Coloca a imagem escolhida no FormData do jeito que cada plataforma entende.
 *
 * - App nativo: o React Native aceita { uri, name, type } e lê o arquivo sozinho.
 * - Navegador (PWA): esse objeto vira o texto "[object Object]" e o servidor recebe
 *   o envio sem arquivo. Aqui a imagem é lida como arquivo de verdade e, se for
 *   grande (foto de celular passa fácil de 5 MB, o limite do servidor), reduzida.
 */
export async function appendImage(formData, uri, baseName) {
  if (Platform.OS !== "web") {
    formData.append("file", { uri, name: `${baseName}.jpg`, type: "image/jpeg" });
    return;
  }
  const original = await (await fetch(uri)).blob();
  const blob = await shrinkForUpload(original);
  const extension = blob.type === "image/png" ? "png" : "jpg";
  formData.append("file", blob, `${baseName}.${extension}`);
}

/** Cabeçalhos do envio: no navegador quem monta o multipart (com o boundary) é ele. */
export function uploadHeaders() {
  return Platform.OS === "web" ? {} : { "Content-Type": "multipart/form-data" };
}

async function shrinkForUpload(blob) {
  let bitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    return blob; // formato que o navegador não abre: manda como veio (o servidor valida)
  }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const isSmallJpegOrPng =
    scale === 1 && blob.size < 1.5 * 1024 * 1024 && /image\/(jpeg|png)/.test(blob.type);
  if (isSmallJpegOrPng) {
    bitmap.close?.();
    return blob;
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff"; // PNG transparente vira fundo branco no JPEG
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const result = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY)
  );
  return result || blob;
}

/** Mensagem de erro legível vinda do servidor (ou da conexão). */
export function uploadErrorMessage(err, fallback) {
  const data = err?.response?.data;
  if (typeof data === "string" && data.trim() && data.length < 200) return data;
  if (data?.message) return data.message;
  if (err?.code === "ECONNABORTED") return "O envio demorou demais. Tente de novo.";
  if (!err?.response) return "Sem conexão com o servidor. Tente de novo.";
  return fallback;
}
