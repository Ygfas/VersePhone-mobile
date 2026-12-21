import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
import { getApiBaseUrl } from '../lib/api';

let currentUserKey = 'guest';
let authToken = null;
let addresses = [];
const memoryCache = { guest: [] };
const listeners = new Set();
let isInitialized = false;
let pendingMapLocation = null;

export function setPendingMapLocation(loc) {
  pendingMapLocation = loc;
  emit();
}

export function getPendingMapLocation() {
  const loc = pendingMapLocation;
  pendingMapLocation = null;
  return loc;
}

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function initStorage() {
  try {
    let activeKey = null;
    if (typeof window !== 'undefined' && window.localStorage) {
      activeKey = window.localStorage.getItem('verse_active_user_key');
    }
    if (!activeKey) {
      activeKey = await AsyncStorage.getItem('verse_active_user_key');
    }
    if (activeKey) {
      currentUserKey = activeKey;
    }

    const saved = await loadFromStorage(currentUserKey);
    addresses = saved;
    isInitialized = true;
    emit();
  } catch (e) {
    console.warn('Init address storage error:', e);
  }
}

initStorage();

async function loadFromStorage(key) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const savedWeb = window.localStorage.getItem(`verse_alamat_user_${key}`);
      if (savedWeb) {
        const parsed = JSON.parse(savedWeb);
        memoryCache[key] = parsed;
        return parsed;
      }
    }
    const savedAsync = await AsyncStorage.getItem(`verse_alamat_user_${key}`);
    if (savedAsync) {
      const parsed = JSON.parse(savedAsync);
      memoryCache[key] = parsed;
      return parsed;
    }
  } catch (e) {
    console.warn('Failed to load alamat_user:', e);
  }
  return memoryCache[key] || [];
}

async function saveToStorage(key, data) {
  memoryCache[key] = data;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(`verse_alamat_user_${key}`, JSON.stringify(data));
    }
    await AsyncStorage.setItem(`verse_alamat_user_${key}`, JSON.stringify(data));
  } catch (e) {
    console.warn('Failed to save alamat_user:', e);
  }
}

// Sinkron ke /api/alamat memakai Bearer token dari auth.js.
async function syncRequest(path, options = {}) {
  if (!authToken) return null;
  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || 'Gagal menyinkronkan alamat.');
  }
  return data;
}

function fromServer(r) {
  return {
    id: String(r.id_alamat),
    serverId: Number(r.id_alamat),
    name: r.nama_penerima || '',
    phone: r.no_hp_penerima || '',
    label: r.label_alamat || 'Rumah',
    detail: r.alamat_lengkap || '',
    kota: r.kota_kecamatan || '',
    kodePos: r.kode_pos || '',
    latitude: r.latitude != null ? Number(r.latitude) : undefined,
    longitude: r.longitude != null ? Number(r.longitude) : undefined,
    isDefault: Number(r.is_primary) === 1,
  };
}

function toPayload(addr) {
  return {
    label_alamat: addr.label || 'Rumah',
    nama_penerima: addr.name || '',
    no_hp_penerima: addr.phone || '',
    alamat_lengkap: addr.detail || '',
    kota_kecamatan: addr.kota || '',
    kode_pos: addr.kodePos || '',
    latitude: addr.latitude ?? null,
    longitude: addr.longitude ?? null,
    is_primary: !!addr.isDefault,
  };
}

async function pullServerAddresses(localAddresses, token, key) {
  try {
    // Dorong alamat lokal yang belum ada di server, lalu server jadi sumber kebenaran.
    for (const addr of localAddresses) {
      if (!addr.serverId) {
        await syncRequest('/api/alamat', { method: 'POST', body: JSON.stringify(toPayload(addr)) });
      }
    }
    const rows = await syncRequest('/api/alamat');
    if (!Array.isArray(rows)) return localAddresses;
    if (authToken !== token || currentUserKey !== key) return localAddresses;
    return rows.map(fromServer);
  } catch {
    return localAddresses; // offline -> tetap pakai lokal
  }
}

export async function setAddressUser(user, token) {
  authToken = token || null;
  if (!user) return; // jangan reset ke guest saat initial load/checkSession
  const newKey = user.id_user || user.id || user.email || user.username || 'user';
  if (currentUserKey !== newKey || !isInitialized) {
    currentUserKey = newKey;
    addresses = await loadFromStorage(currentUserKey);
    emit();
  }
  if (authToken) {
    const synced = await pullServerAddresses(addresses, authToken, newKey);
    if (currentUserKey === newKey && authToken === token) {
      addresses = synced;
      await saveToStorage(newKey, addresses);
      emit();
    }
  }
}

export async function clearAddressUser() {
  authToken = null;
  currentUserKey = 'guest';
  addresses = await loadFromStorage('guest');
  emit();
}

export function getAddresses() {
  return addresses;
}

export async function addAddress(addr) {
  const tempId = `local-${Date.now()}`;
  let newAddr = {
    id: tempId,
    name: addr.name || '',
    phone: addr.phone || '',
    label: addr.label || 'Rumah',
    detail: addr.detail || '',
    kota: addr.kota || '',
    kodePos: addr.kodePos || '',
    latitude: addr.latitude,
    longitude: addr.longitude,
    isDefault: addresses.length === 0 ? true : (addr.isDefault || false),
  };

  const prev = addresses;
  if (newAddr.isDefault) {
    addresses = addresses.map(a => ({ ...a, isDefault: false }));
  }
  addresses = [newAddr, ...addresses];
  saveToStorage(currentUserKey, addresses);
  emit();

  if (authToken) {
    try {
      const res = await syncRequest('/api/alamat', { method: 'POST', body: JSON.stringify(toPayload(newAddr)) });
      if (!res?.id_alamat) throw new Error('Gagal menyimpan alamat.');
      newAddr = { ...newAddr, id: String(res.id_alamat), serverId: Number(res.id_alamat) };
      addresses = addresses.map(a => (a.id === tempId ? newAddr : a));
      saveToStorage(currentUserKey, addresses);
      emit();
    } catch (e) {
      addresses = prev;
      saveToStorage(currentUserKey, addresses);
      emit();
      throw e;
    }
  }
  return newAddr;
}

export async function updateAddress(id, updatedData) {
  const prev = addresses;
  const target = addresses.find(a => a.id === id);
  if (!target) return;

  if (updatedData.isDefault) {
    addresses = addresses.map(a => ({ ...a, isDefault: false }));
  }
  addresses = addresses.map(a => a.id === id ? { ...a, ...updatedData } : a);
  saveToStorage(currentUserKey, addresses);
  emit();

  if (authToken) {
    try {
      const updated = addresses.find(a => a.id === id);
      if (target.serverId) {
        await syncRequest(`/api/alamat/${target.serverId}`, {
          method: 'PUT',
          body: JSON.stringify(toPayload(updated)),
        });
      } else {
        const res = await syncRequest('/api/alamat', { method: 'POST', body: JSON.stringify(toPayload(updated)) });
        if (res?.id_alamat) {
          addresses = addresses.map(a => a.id === id ? { ...a, id: String(res.id_alamat), serverId: Number(res.id_alamat) } : a);
          saveToStorage(currentUserKey, addresses);
          emit();
        }
      }
    } catch (e) {
      addresses = prev;
      saveToStorage(currentUserKey, addresses);
      emit();
      throw e;
    }
  }
}

export function deleteAddress(id) {
  const prev = addresses;
  const removed = addresses.find(a => a.id === id);
  addresses = addresses.filter(a => a.id !== id);
  let promoted = null;
  if (addresses.length > 0 && !addresses.some(a => a.isDefault)) {
    promoted = addresses[0];
    addresses = addresses.map((a, i) => (i === 0 ? { ...a, isDefault: true } : a));
  }
  saveToStorage(currentUserKey, addresses);
  emit();

  if (authToken) {
    const serverId = removed?.serverId;
    if (serverId) {
      syncRequest(`/api/alamat/${serverId}`, { method: 'DELETE' }).catch(() => {});
    }
    if (promoted?.serverId) {
      syncRequest(`/api/alamat/${promoted.serverId}`, {
        method: 'PUT',
        body: JSON.stringify({ is_primary: true }),
      }).catch(() => {});
    }
  }
}

export function setDefaultAddress(id) {
  const prev = addresses;
  addresses = addresses.map(a => ({ ...a, isDefault: a.id === id }));
  saveToStorage(currentUserKey, addresses);
  emit();

  if (authToken) {
    const target = addresses.find(a => a.id === id);
    if (target?.serverId) {
      syncRequest(`/api/alamat/${target.serverId}`, {
        method: 'PUT',
        body: JSON.stringify({ is_primary: true }),
      }).catch(() => {
        addresses = prev;
        saveToStorage(currentUserKey, addresses);
        emit();
      });
    }
  }
}

// Reverse geocoding helper - converts lat/long to address
export async function reverseGeocode(latitude, longitude) {
  try {
    const results = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (results && results.length > 0) {
      const place = results[0];
      // Build Indonesian address format
      const parts = [
        place.street || place.name,
        place.subregion || place.district,
        place.region || place.city,
        place.postalCode,
        place.country,
      ].filter(Boolean);
      return parts.join(', ');
    }
  } catch (e) {
    console.warn('Reverse geocode failed:', e);
  }
  return `Lat: ${latitude.toFixed(4)}, Long: ${longitude.toFixed(4)}`;
}

// Automated GPS location detection with reverse geocoding
export async function detectCurrentLocationAddress() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Izin lokasi ditolak.');
  }

  const location = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
    timeout: 10000,
  });

  const { latitude, longitude } = location.coords;
  const addressDetail = await reverseGeocode(latitude, longitude);

  return {
    detail: addressDetail,
    latitude,
    longitude,
  };
}

export function useAddresses() {
  return useSyncExternalStore(subscribe, getAddresses, getAddresses);
}
