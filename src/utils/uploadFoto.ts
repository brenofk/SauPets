// src/utils/uploadFoto.ts
import { Platform } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { API_URL } from "../config/config";
import { TAMANHO_MAX_IMAGEM_BYTES } from "./validacoes";

/**
 * Envia a imagem selecionada via multipart/form-data para POST /upload usando authFetch (de AuthContext).
 */
export async function fazerUploadFoto(
  asset: ImagePicker.ImagePickerAsset,
  authFetch: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>
): Promise<string> {
  if (asset.fileSize && asset.fileSize > TAMANHO_MAX_IMAGEM_BYTES) {
    throw new Error("A imagem deve ter no máximo 5 MB.");
  }

  const formData = new FormData();
  const mimeType = asset.mimeType || "image/jpeg";
  const extensao = mimeType.split("/")[1] || "jpg";
  const nomeArquivo = asset.fileName || "foto-" + Date.now() + "." + extensao;

  if (Platform.OS === "web") {
    const resp = await fetch(asset.uri);
    const blob = await resp.blob();
    if (blob.size > TAMANHO_MAX_IMAGEM_BYTES) {
      throw new Error("A imagem deve ter no máximo 5 MB.");
    }
    formData.append("foto", blob, nomeArquivo);
  } else {
    formData.append("foto", {
      uri: asset.uri,
      name: nomeArquivo,
      type: mimeType,
    } as any);
  }

  const response = await authFetch(`${API_URL}/upload`, {
    method: "POST",
    body: formData,
  });

  if (response.status === 401 || response.status === 403) {
    throw new Error("Sessão expirada. Faça login novamente.");
  }

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData.error || "Erro ao enviar imagem.");
  }

  const data = await response.json();
  return data.url;
}
