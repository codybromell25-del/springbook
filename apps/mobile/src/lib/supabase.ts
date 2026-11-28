import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { AppState, Platform } from "react-native";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  throw new Error("Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY — copy .env.example to .env");
}

/**
 * Session storage: SecureStore (Keychain / Keystore) on device, AsyncStorage on web.
 * SecureStore has a 2 KB value limit, so large sessions are chunked.
 */
const CHUNK = 1800;
const secureStorage = {
  async getItem(k: string) {
    const count = await SecureStore.getItemAsync(`${k}.n`);
    if (!count) return SecureStore.getItemAsync(k);
    const parts: string[] = [];
    for (let i = 0; i < Number(count); i++) parts.push((await SecureStore.getItemAsync(`${k}.${i}`)) ?? "");
    return parts.join("");
  },
  async setItem(k: string, v: string) {
    if (v.length <= CHUNK) {
      await SecureStore.setItemAsync(k, v);
      await SecureStore.deleteItemAsync(`${k}.n`);
      return;
    }
    const n = Math.ceil(v.length / CHUNK);
    for (let i = 0; i < n; i++) await SecureStore.setItemAsync(`${k}.${i}`, v.slice(i * CHUNK, (i + 1) * CHUNK));
    await SecureStore.setItemAsync(`${k}.n`, String(n));
    await SecureStore.deleteItemAsync(k);
  },
  async removeItem(k: string) {
    const count = await SecureStore.getItemAsync(`${k}.n`);
    for (let i = 0; i < Number(count ?? 0); i++) await SecureStore.deleteItemAsync(`${k}.${i}`);
    await SecureStore.deleteItemAsync(`${k}.n`);
    await SecureStore.deleteItemAsync(k);
  },
};

// Expo Router pre-renders web routes in Node, where there is no window/storage.
const isServer = Platform.OS === "web" && typeof window === "undefined";

export const supabase = createClient(url, key, {
  auth: {
    storage: isServer ? undefined : Platform.OS === "web" ? AsyncStorage : secureStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === "web",
  },
});

// Keep tokens fresh while the app is in the foreground.
if (Platform.OS !== "web") {
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
