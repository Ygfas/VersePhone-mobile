// Uji store auth & cart tanpa device/React Native.
// Jalankan: node --test scripts/test-stores.mjs  (atau lewat `npm test`)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

// --- Stub modul native supaya store bisa di-impor di Node ---
const storage = new Map();
const stubs = {
  'react-native': `
    export const AppState = { addEventListener: () => ({ remove() {} }) };
    export const Platform = { OS: 'android', select: (o) => o.android ?? o.default };
  `,
  '@react-native-async-storage/async-storage': `
    const store = globalThis.__mockStorage;
    export default {
      getItem: async (k) => (store.has(k) ? store.get(k) : null),
      setItem: async (k, v) => { store.set(k, v); },
      removeItem: async (k) => { store.delete(k); },
    };
  `,
  'expo-web-browser': `
    export const maybeCompleteAuthSession = () => {};
    export const openAuthSessionAsync = async () => ({ type: 'cancel' });
  `,
  'expo-linking': `
    export const createURL = () => 'exp://mock';
    export const openURL = async () => {};
  `,
  'expo-constants': `export default { expoConfig: {}, expoGoConfig: {} };`,
  'expo-location': `
    export const requestForegroundPermissionsAsync = async () => ({ status: 'denied', granted: false });
    export const getCurrentPositionAsync = async () => ({ coords: { latitude: 0, longitude: 0 } });
    export const reverseGeocodeAsync = async () => [];
    export const getLastKnownPositionAsync = async () => null;
  `,
  'expo-crypto': `export const randomUUID = () => '00000000-0000-4000-8000-000000000000';`,
};

globalThis.__mockStorage = storage;

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (Object.prototype.hasOwnProperty.call(stubs, specifier)) {
      return {
        url: `data:text/javascript,${encodeURIComponent(stubs[specifier])}`,
        shortCircuit: true,
      };
    }
    try {
      return nextResolve(specifier, context);
    } catch (err) {
      // Kode app memakai impor relatif tanpa ekstensi (diselesaikan Metro).
      if (specifier.startsWith('.') && !/\.[a-z]+$/i.test(specifier)) {
        return nextResolve(`${specifier}.js`, context);
      }
      throw err;
    }
  },
});

const cart = await import('../src/store/cart.js');
const auth = await import('../src/store/auth.js');

const barang = {
  id: 7,
  id_produk: 7,
  id_detail_produk: 11,
  brand: 'Samsung',
  name: 'Galaxy S26',
  price: 10_000_000,
  color: 'Black',
  ram: '16',
  rom: '1 TB',
  qty: 1,
};
const KEY = '7-Black-16-1 TB';

test('cart: tambah, gabung varian sama, varian beda terpisah', () => {
  cart.clearCart();
  cart.addToCart(barang);
  cart.addToCart(barang);
  cart.addToCart({ ...barang, color: 'White' });

  const items = cart.getCart();
  assert.equal(items.length, 2);
  assert.equal(items.find((i) => i.cartKey === KEY).qty, 2);
  assert.equal(items.find((i) => i.cartKey === '7-White-16-1 TB').qty, 1);
});

test('cart: update qty 0 menghapus, toggle check, toggle semua', () => {
  cart.clearCart();
  cart.addToCart(barang);
  cart.addToCart({ ...barang, id: 8, id_produk: 8, color: 'White' });

  cart.updateCartQty(KEY, 3);
  assert.equal(cart.getCart().find((i) => i.cartKey === KEY).qty, 3);
  assert.equal(cart.getCart().find((i) => i.cartKey === KEY).checked, true);

  cart.toggleCartItemCheck(KEY);
  assert.equal(cart.getCart().find((i) => i.cartKey === KEY).checked, false);

  cart.toggleAllCartCheck(false);
  assert.ok(cart.getCart().every((i) => i.checked === false));

  cart.updateCartQty(KEY, 0);
  assert.equal(cart.getCart().find((i) => i.cartKey === KEY), undefined);
  assert.equal(cart.getCart().length, 1);

  cart.removeFromCart('8-White-16-1 TB');
  assert.equal(cart.getCart().length, 0);
});

test('cart: tersimpan ke storage (persist)', async () => {
  cart.clearCart();
  cart.addToCart(barang);
  await new Promise((r) => setTimeout(r, 10));
  const raw = storage.get('verse_cart_guest');
  assert.ok(raw, 'cart guest tersimpan di AsyncStorage');
  assert.equal(JSON.parse(raw)[0].cartKey, KEY);
});

test('auth: header Bearer ikut token, kosong saat logout', async () => {
  auth.setAuth({ id: 1, username: 'budi', role: 'user' }, null, 'tok-abc');
  assert.equal(auth.getAuthToken(), 'tok-abc');
  assert.deepEqual(auth.getAuthHeaders({ 'Content-Type': 'application/json' }), {
    'Content-Type': 'application/json',
    Authorization: 'Bearer tok-abc',
  });

  auth.clearAuth();
  assert.equal(auth.getAuthToken(), null);
  assert.deepEqual(auth.getAuthHeaders({ A: '1' }), { A: '1' });
});
