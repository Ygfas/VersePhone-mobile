import { useSyncExternalStore } from "react";
import { AppState, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { getApiBaseUrl, fetchJson } from "../lib/api";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { setWishlistUser, clearWishlistUser } from "./wishlist";
import { setCartUser, clearCartUser } from "./cart";
import { setAddressUser, clearAddressUser } from "./address";

WebBrowser.maybeCompleteAuthSession();

function buatState() {
  try {
    const Crypto = require("expo-crypto");
    if (typeof Crypto.randomUUID === "function") return Crypto.randomUUID();
  } catch {
    // native module tidak tersedia di build ini
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

const AUTH_STORAGE_KEY = "@versephone_auth_v1";
const TOKEN_STORAGE_KEY = "@versephone_token_v1";

// Token sesi disimpan di SecureStore (Keychain/Keystore) di native;
// web tidak punya SecureStore jadi fallback ke AsyncStorage.
const secureStore = Platform.OS === "web" ? null : SecureStore;

async function simpanToken(token) {
  try {
    if (!token) {
      if (secureStore) await secureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
      await AsyncStorage.removeItem(TOKEN_STORAGE_KEY);
      return;
    }
    if (secureStore) await secureStore.setItemAsync(TOKEN_STORAGE_KEY, token);
    else await AsyncStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Abaikan error penyimpanan token agar tidak memblokir login
  }
}

async function ambilToken() {
  try {
    if (secureStore) {
      const token = await secureStore.getItemAsync(TOKEN_STORAGE_KEY);
      if (token) return token;
    }
    return await AsyncStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

let authState = {
  user: null,
  token: null,
  isLoading: true,
  error: null,
};

const listeners = new Set();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return authState;
}

export function getAuthToken() {
  return authState.token;
}

export function getAuthHeaders(extra = {}) {
  const headers = { ...extra };
  if (authState.token) {
    headers.Authorization = `Bearer ${authState.token}`;
  }
  return headers;
}

async function persistAuth(user, token) {
  try {
    if (user) {
      // Token tidak lagi ikut di JSON AsyncStorage.
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user }));
      await simpanToken(token);
    } else {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
      await simpanToken(null);
    }
  } catch {
    // Abaikan error penyimpanan lokal agar tidak memblokir login
  }
}

async function apiRequest(endpoint, options = {}) {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${endpoint}`;

  const defaultOptions = {
    headers: getAuthHeaders({
      "Content-Type": "application/json",
    }),
    credentials: "include",
  };

  // Tanpa timeout, login bisa menggantung selamanya saat server/DB tidak
  // merespons ("login lama kyk ga terhubung"). Batasi 15 detik.
  return fetchJson(
    url,
    {
      ...defaultOptions,
      ...options,
      headers: {
        ...defaultOptions.headers,
        ...(options.headers || {}),
      },
    },
    15000
  );
}

export function setAuth(user, error = null, token = authState.token) {
  authState = { user, token: user ? token : null, isLoading: false, error };
  if (user) {
    setWishlistUser(user, token);
    setCartUser(user, token);
    setAddressUser(user, token);
    persistAuth(user, token);
  }
  emit();
}

export function setLoading(isLoading) {
  authState = { ...authState, isLoading };
  emit();
}

export function clearAuth() {
  authState = { user: null, token: null, isLoading: false, error: null };
  clearWishlistUser();
  clearCartUser();
  clearAddressUser();
  persistAuth(null, null);
  emit();
}

export async function login(emailOrUsername, password) {
  setLoading(true);
  try {
    const data = await apiRequest("/api/login", {
      method: "POST",
      body: JSON.stringify({ emailOrUsername, password }),
    });
    setAuth(data.user, null, data.token || null);
    return { success: true, role: data.role, user: data.user };
  } catch (error) {
    setAuth(null, error.message, null);
    return { success: false, error: error.message };
  }
}

export async function register(name, phone, email, password) {
  setLoading(true);
  try {
    const data = await apiRequest("/api/register", {
      method: "POST",
      body: JSON.stringify({ name, phone, email, password }),
    });
    setAuth(null, null, null);
    return { success: true, username: data.username };
  } catch (error) {
    setAuth(null, error.message, null);
    return { success: false, error: error.message };
  }
}

// Login Google lewat browser sistem (bukan WebView) supaya Google tidak
// memblokir dengan error "disallowed_useragent". Sesi dibuat di server oleh
// callback Google, aplikasi tinggal mengambil tokennya.
export async function loginWithGoogle() {
  setLoading(true);
  try {
    const baseUrl = getApiBaseUrl();
    // expo-crypto bisa absen di build yang belum memuat native module-nya;
    // muat opsional saja supaya boot app tidak crash.
    const state = buatState();
    const redirect = Linking.createURL("google-auth");

    const authUrl = `${baseUrl}/api/auth/google-web?state=${encodeURIComponent(
      state
    )}&redirect=${encodeURIComponent(redirect)}`;

    // Browser sistem (Custom Tab / SFSafariViewController), bukan WebView.
    WebBrowser.openAuthSessionAsync(authUrl, redirect).catch(() => {});

    // Callback Google menyimpan sesi di server; ambil tokennya di sini.
    const ambilSesi = async () => {
      try {
        const res = await fetch(
          `${baseUrl}/api/auth/google/session?state=${encodeURIComponent(state)}`
        );
        if (!res.ok) return null;
        const data = await res.json();
        return data.token && data.user ? data : null;
      } catch {
        return null; // jaringan belum siap
      }
    };

    // Hentikan polling segera setelah pengguna kembali dari browser tanpa
    // menyelesaikan login (biar tidak menggantung 2 menit).
    let leftApp = false;
    let cameBack = false;
    const appStateSub = AppState.addEventListener("change", (next) => {
      if (next === "background") leftApp = true;
      else if (next === "active" && leftApp) cameBack = true;
    });

    const deadline = Date.now() + 120000;
    let sesi = null;
    while (Date.now() < deadline) {
      sesi = await ambilSesi();
      if (sesi) break;
      if (cameBack) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        sesi = await ambilSesi();
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    appStateSub.remove();

    if (sesi) {
      setAuth(sesi.user, null, sesi.token);
      return { success: true, role: sesi.role, user: sesi.user };
    }

    setAuth(null, "Login dibatalkan", null);
    return { success: false, error: "Login dibatalkan" };
  } catch (error) {
    setAuth(null, error.message, null);
    return { success: false, error: error.message };
  }
}

export async function logout() {
  try {
    await apiRequest("/api/logout", { method: "POST" });
  } catch {
    // Abaikan error jaringan saat logout agar sesi lokal tetap bersih
  }
  clearAuth();
}

// Perbarui profil (username & nomor telepon) lalu sinkronkan state global.
export async function updateProfile({ username, no_hp }) {
  try {
    const data = await apiRequest("/api/profile", {
      method: "PUT",
      body: JSON.stringify({ username, no_hp }),
    });
    setAuth(data.user, null, data.token || authState.token);
    return { success: true, user: data.user, message: data.message };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Foto profil: file dikirim multipart, bukan JSON, jadi tidak lewat apiRequest.
async function sendProfilePhoto(method, asset) {
  const headers = getAuthHeaders();
  let body;
  if (asset) {
    const type = asset.mimeType || 'image/jpeg';
    body = new FormData();
    body.append('foto', {
      uri: asset.uri,
      name: asset.fileName || `foto.${type.split('/')[1] || 'jpg'}`,
      type,
    });
  }

  try {
    const res = await fetch(`${getApiBaseUrl()}/api/profile/photo`, { method, headers, body });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Gagal memperbarui foto profil.');
    setAuth(data.user, null, data.token || authState.token);
    return { success: true, user: data.user, message: data.message };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export function updateProfilePhoto(asset) {
  return sendProfilePhoto('POST', asset);
}

export function removeProfilePhoto() {
  return sendProfilePhoto('DELETE');
}

export async function checkSession() {
  setLoading(true);
  try {
    const savedRaw = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    if (savedRaw && !authState.token) {
      const parsed = JSON.parse(savedRaw);
      let token = await ambilToken();
      // Migrasi sesi lama: dulu token tersimpan di JSON AsyncStorage.
      if (!token && parsed?.token) {
        token = parsed.token;
        await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user: parsed.user }));
        await simpanToken(token);
      }
      if (parsed?.user && token) {
        authState = { ...authState, user: parsed.user, token };
      }
    }
  } catch {
    // Abaikan cache rusak
  }

  try {
    const data = await apiRequest("/api/auth/session");
    if (data.user) {
      setAuth(data.user, null, authState.token);
      return data.user;
    }
    clearAuth();
    return null;
  } catch {
    // Jika server tidak terjangkau sementara, pertahankan sesi lokal jika ada token
    if (authState.user && authState.token) {
      setAuth(authState.user, null, authState.token);
      return authState.user;
    }
    clearAuth();
    return null;
  }
}

export function useAuth() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
