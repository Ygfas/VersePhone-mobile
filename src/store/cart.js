import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApiBaseUrl } from '../lib/api';

let currentUserKey = 'guest';
let authToken = null;
let cartItems = [];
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
    cartItems = saved;
    isInitialized = true;
    emit();
  } catch (e) {
    console.warn('Init cart storage error:', e);
  }
}

initStorage();

async function loadFromStorage(key) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const savedWeb = window.localStorage.getItem(`verse_cart_${key}`);
      if (savedWeb) {
        const parsed = JSON.parse(savedWeb);
        memoryCache[key] = parsed;
        return parsed;
      }
    }
    const savedAsync = await AsyncStorage.getItem(`verse_cart_${key}`);
    if (savedAsync) {
      const parsed = JSON.parse(savedAsync);
      memoryCache[key] = parsed;
      return parsed;
    }
  } catch (e) {
    console.warn('Failed to load cart:', e);
  }
  return memoryCache[key] || [];
}

async function saveToStorage(key, data) {
  memoryCache[key] = data;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(`verse_cart_${key}`, JSON.stringify(data));
      window.localStorage.setItem('verse_active_user_key', key);
    }
    await AsyncStorage.setItem(`verse_cart_${key}`, JSON.stringify(data));
    await AsyncStorage.setItem('verse_active_user_key', key);
  } catch (e) {
    console.warn('Failed to save cart:', e);
  }
}

// Sinkron ke /api/cart memakai Bearer token yang sama dengan auth.js.
// Gagal jaringan -> null (pemanggil fallback ke data lokal).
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

function fromServer(r) {
  const color = r.warna || '';
  const ram = r.RAM || '';
  const rom = r.ROM || '';
  return {
    id: r.id_produk,
    id_produk: r.id_produk,
    id_detail_produk: r.id_detail_produk,
    brand: r.brand,
    name: r.nama_produk,
    price: Number(r.harga) || 0,
    image: r.image ? `${getApiBaseUrl()}${r.image}` : '',
    color,
    ram,
    rom,
    qty: Number(r.qty) || 1,
    stock: r.stok,
    checked: true,
    cartKey: `${r.id_produk}-${color || 'default'}-${ram}-${rom}`,
  };
}

async function pullServerCart(localItems) {
  if (!authToken) return localItems;
  // Item lama tanpa id_detail_produk belum bisa dipetakan ke cart_item; tetap lokal.
  const pushable = localItems.filter((i) => i.id_detail_produk);
  const unpushable = localItems.filter((i) => !i.id_detail_produk);

  let rows = null;
  if (pushable.length) {
    rows = await syncRequest('/api/cart', {
      method: 'POST',
      body: JSON.stringify({
        items: pushable.map((i) => ({ id_detail_produk: i.id_detail_produk, qty: i.qty || 1 })),
      }),
    });
  }
  if (!Array.isArray(rows)) rows = await syncRequest('/api/cart');
  if (!Array.isArray(rows)) return localItems;

  const checkedByKey = new Map(localItems.map((i) => [i.cartKey || i.id, i.checked]));
  const serverItems = rows.map((r) => {
    const item = fromServer(r);
    return { ...item, checked: checkedByKey.has(item.cartKey) ? checkedByKey.get(item.cartKey) : true };
  });
  // ponytail: cart_item keyed id_detail_produk (1 baris per varian), item tanpa id varian tetap lokal.
  return [...serverItems, ...unpushable];
}

export async function setCartUser(user, token) {
  authToken = token || null;
  const newKey = user ? (user.id || user.email || user.username || 'user') : null;
  if (!newKey) return;
  if (currentUserKey !== newKey || !isInitialized) {
    currentUserKey = newKey;
    cartItems = await loadFromStorage(currentUserKey);
    saveToStorage(currentUserKey, cartItems);
    emit();
  }
  if (authToken && currentUserKey === newKey) {
    const synced = await pullServerCart(cartItems);
    if (currentUserKey === newKey && authToken === token) {
      cartItems = synced;
      saveToStorage(newKey, cartItems);
      emit();
    }
  }
}

export async function clearCartUser() {
  authToken = null;
  currentUserKey = 'guest';
  cartItems = await loadFromStorage('guest');
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem('verse_active_user_key');
  }
  await AsyncStorage.removeItem('verse_active_user_key');
  emit();
}

export function getCart() {
  return cartItems;
}

export function addToCart(item) {
  // Unik berdasarkan ID produk + warna + RAM + ROM
  const itemKey = `${item.id}-${item.color || 'default'}-${item.ram || ''}-${item.rom || ''}`;
  const existingIndex = cartItems.findIndex((i) => (i.cartKey || i.id) === itemKey);

  if (existingIndex > -1) {
    const updated = [...cartItems];
    updated[existingIndex] = {
      ...updated[existingIndex],
      qty: updated[existingIndex].qty + (item.qty || 1),
    };
    cartItems = updated;
  } else {
    cartItems = [{ ...item, cartKey: itemKey, qty: item.qty || 1, checked: true }, ...cartItems];
  }

  saveToStorage(currentUserKey, cartItems);
  emit();

  const line = cartItems.find((i) => (i.cartKey || i.id) === itemKey);
  if (authToken && item.id_detail_produk) {
    syncRequest('/api/cart', {
      method: 'POST',
      body: JSON.stringify({
        items: [{ id_detail_produk: item.id_detail_produk, qty: line?.qty || item.qty || 1 }],
      }),
    });
  }
}

export function updateCartQty(cartKey, qty) {
  if (qty <= 0) {
    removeFromCart(cartKey);
    return;
  }
  const target = cartItems.find((i) => (i.cartKey || i.id) === cartKey);
  cartItems = cartItems.map((i) => ((i.cartKey || i.id) === cartKey ? { ...i, qty } : i));
  saveToStorage(currentUserKey, cartItems);
  emit();
  if (authToken && target?.id_detail_produk) {
    syncRequest('/api/cart', {
      method: 'PUT',
      body: JSON.stringify({ id_detail_produk: target.id_detail_produk, qty }),
    });
  }
}

export function toggleCartItemCheck(cartKey) {
  cartItems = cartItems.map((i) => ((i.cartKey || i.id) === cartKey ? { ...i, checked: !i.checked } : i));
  saveToStorage(currentUserKey, cartItems);
  emit();
}

export function toggleAllCartCheck(checkedState) {
  cartItems = cartItems.map((i) => ({ ...i, checked: checkedState }));
  saveToStorage(currentUserKey, cartItems);
  emit();
}

export function removeFromCart(cartKey) {
  const target = cartItems.find((i) => (i.cartKey || i.id) === cartKey);
  cartItems = cartItems.filter((i) => (i.cartKey || i.id) !== cartKey);
  saveToStorage(currentUserKey, cartItems);
  emit();
  if (authToken && target?.id_detail_produk) {
    syncRequest(`/api/cart?id_detail_produk=${encodeURIComponent(target.id_detail_produk)}`, {
      method: 'DELETE',
    });
  }
}

export function clearCart() {
  cartItems = [];
  saveToStorage(currentUserKey, cartItems);
  emit();
  if (authToken) syncRequest('/api/cart?all=1', { method: 'DELETE' });
}

export function useCart() {
  return useSyncExternalStore(subscribe, getCart, getCart);
}
