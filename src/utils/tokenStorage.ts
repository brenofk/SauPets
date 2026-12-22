// src/utils/tokenStorage.ts
import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

const ACCESS_KEY = "saupet_access_token";
const REFRESH_KEY = "saupet_refresh_token";

export async function salvarTokens(accessToken: string, refreshToken: string) {
  if (Platform.OS === "web") return;
  await SecureStore.setItemAsync(ACCESS_KEY, accessToken);
  await SecureStore.setItemAsync(REFRESH_KEY, refreshToken);
}

export async function obterAccessToken(): Promise<string | null> {
  if (Platform.OS === "web") return null;
  return SecureStore.getItemAsync(ACCESS_KEY);
}

export async function obterRefreshToken(): Promise<string | null> {
  if (Platform.OS === "web") return null;
  return SecureStore.getItemAsync(REFRESH_KEY);
}

export async function limparTokens() {
  if (Platform.OS === "web") return;
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}