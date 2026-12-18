import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBaseUrl } from '../lib/api';

// Store wishlist per pengguna dengan persistensi AsyncStorage & localStorage
let currentUserKey = 'guest';
let authToken = null;
let items = [];
const memoryCache = { guest: [] };
const listeners = new Set();
let isInitialized = false;

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// Inisialisasi awal dari storage saat module di-load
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

    const savedItems = await loadFromStorage(currentUserKey);
    items = savedItems;
    isInitialized = true;
    emit();
  } catch (e) {
    console.warn('Init wishlist storage error:', e);
  }
}

initStorage();

async function loadFromStorage(key) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const savedWeb = window.localStorage.getItem(`verse_wishlist_${key}`);
      if (savedWeb) {
        const parsed = JSON.parse(savedWeb);
        memoryCache[key] = parsed;
        return parsed;
      }
    }
    const savedAsync = await AsyncStorage.getItem(`verse_wishlist_${key}`);
    if (savedAsync) {
      const parsed = JSON.parse(savedAsync);
      memoryCache[key] = parsed;
      return parsed;
    }
  } catch (e) {
    console.warn('Failed to load wishlist:', e);
  }
  return memoryCache[key] || [];
}

async function saveToStorage(key, data) {
  memoryCache[key] = data;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(`verse_wishlist_${key}`, JSON.stringify(data));
      window.localStorage.setItem('verse_active_user_key', key);
    }
    await AsyncStorage.setItem(`verse_wishlist_${key}`, JSON.stringify(data));
    await AsyncStorage.setItem('verse_active_user_key', key);
  } catch (e) {
    console.warn('Failed to save wishlist:', e);
  }
}

// Sinkron ke /api/wishlist memakai Bearer token dari auth.js.
async function syncRequest(path, options = {}) {
  if (!authToken) return null;
  try {
    const res = await fetch(`${getApiBaseUrl()}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
        ...(options.headers || {}),
      },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function idProdukOf(item) {
  const raw = item?.id_produk ?? item?.id;
  const m = String(raw ?? '').match(/(\d+)$/);
  return m ? Number(m[1]) : null;
}

function fromServer(r) {
  const idProduk = Number(r.id_produk);
  const name = r.nama_produk || r.brand || 'Produk';
  return {
    id: `product-${idProduk}`,
    id_produk: idProduk,
    slug: String(name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    brand: r.brand || '',
    name,
    price: `Rp ${Number(r.harga || 0).toLocaleString('id-ID')}`,
    image: r.image ? `${getApiBaseUrl()}${r.image}` : '',
  };
}

async function pullServerWishlist(localItems) {
  if (!authToken) return localItems;
  // Dorong item lokal yang belum ada di server, lalu server jadi sumber kebenaran.
  for (const it of localItems) {
    const idProduk = idProdukOf(it);
    if (idProduk) {
      await syncRequest('/api/wishlist', {
        method: 'POST',
        body: JSON.stringify({ id_produk: idProduk }),
      });
    }
  }
  const rows = await syncRequest('/api/wishlist');
  if (!Array.isArray(rows)) return localItems; // offline -> tetap pakai lokal
  return rows.map(fromServer);
}

export async function setWishlistUser(user, token) {
  authToken = token || null;
  const newKey = user ? (user.id || user.email || user.username || 'user') : null;
  if (!newKey) return; // Jangan reset ke guest jika user null saat initial load/checkSession
  if (currentUserKey !== newKey || !isInitialized) {
    currentUserKey = newKey;
    items = await loadFromStorage(currentUserKey);
    saveToStorage(currentUserKey, items);
    emit();
  }
  if (authToken && currentUserKey === newKey) {
    const synced = await pullServerWishlist(items);
    if (currentUserKey === newKey && authToken === token) {
      items = synced;
      saveToStorage(newKey, items);
      emit();
    }
  }
}

export async function clearWishlistUser() {
  authToken = null;
  currentUserKey = 'guest';
  items = await loadFromStorage('guest');
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem('verse_active_user_key');
  }
  await AsyncStorage.removeItem('verse_active_user_key');
  emit();
}

export function getWishlist() {
  return items;
}

export function addToWishlist(item) {
  if (!items.some((i) => i.id === item.id)) {
    items = [item, ...items];
    saveToStorage(currentUserKey, items);
    emit();
    const idProduk = idProdukOf(item);
    if (authToken && idProduk) {
      syncRequest('/api/wishlist', {
        method: 'POST',
        body: JSON.stringify({ id_produk: idProduk }),
      });
    }
  }
}

export function removeFromWishlist(id) {
  const removed = items.find((i) => i.id === id);
  const before = items.length;
  items = items.filter((i) => i.id !== id);
  if (items.length !== before) {
    saveToStorage(currentUserKey, items);
    emit();
    const idProduk = idProdukOf(removed);
    if (authToken && idProduk) {
      syncRequest(`/api/wishlist?id_produk=${encodeURIComponent(idProduk)}`, { method: 'DELETE' });
    }
  }
}

export function useWishlist() {
  return useSyncExternalStore(subscribe, getWishlist);
}
