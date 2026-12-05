import { useSyncExternalStore } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { getApiBaseUrl } from "../lib/api";
import * as AuthSession from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";
import Constants from "expo-constants";
import { setWishlistUser, clearWishlistUser } from "./wishlist";
import { setCartUser, clearCartUser } from "./cart";
import { setAddressUser, clearAddressUser } from "./address";

WebBrowser.maybeCompleteAuthSession();

const AUTH_STORAGE_KEY = "@versephone_auth_v1";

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
      await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ user, token: token || null }));
    } else {
      await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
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

  const response = await fetch(url, {
    ...defaultOptions,
    ...options,
    headers: {
      ...defaultOptions.headers,
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || errorData.message || `HTTP ${response.status}`);
  }

  return response.json();
}

export function setAuth(user, error = null, token = authState.token) {
  authState = { user, token: user ? token : null, isLoading: false, error };
  if (user) {
    setWishlistUser(user);
    setCartUser(user);
    setAddressUser(user);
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

export async function loginWithGoogle() {
  setLoading(true);
  try {
    const clientId =
      Constants.expoConfig?.extra?.Google_client_auth ||
      process.env.Google_client_auth ||
      "56321620017-urs0kl8hr0lghilh2h6sie3o51s3pijv.apps.googleusercontent.com";

    const redirectUri = "com.versephone.app://oauth2redirect";

    const discovery = await AuthSession.fetchDiscoveryAsync("https://accounts.google.com");

    const authRequest = new AuthSession.AuthRequest({
      clientId,
      scopes: ["openid", "profile", "email"],
      redirectUri,
      responseType: AuthSession.ResponseType.Code,
      usePKCE: true,
    });

    const result = await authRequest.promptAsync(discovery);

    if (result.type === "success") {
      const { code } = result.params;
      const data = await apiRequest("/api/auth/google", {
        method: "POST",
        body: JSON.stringify({ code }),
      });

      setAuth(data.user, null, data.token || null);
      return { success: true, role: data.role, user: data.user };
    }
    if (result.type === "cancel") {
      setAuth(null, "Login dibatalkan", null);
      return { success: false, error: "Login dibatalkan" };
    }
    throw new Error(result.error?.message || "Gagal login Google");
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

export async function checkSession() {
  setLoading(true);
  try {
    const savedRaw = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    if (savedRaw && !authState.token) {
      const parsed = JSON.parse(savedRaw);
      if (parsed?.user && parsed?.token) {
        authState = { ...authState, user: parsed.user, token: parsed.token };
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
  return useSyncExternalStore(subscribe, getSnapshot);
}
