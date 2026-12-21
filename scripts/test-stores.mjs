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
  'expo-secure-store': `
    const store = globalThis.__mockSecure;
    export const setItemAsync = async (k, v) => { store.set(k, v); };
    export const getItemAsync = async (k) => (store.has(k) ? store.get(k) : null);
    export const deleteItemAsync = async (k) => { store.delete(k); };
  `,
};

globalThis.__DEV__ = false;
globalThis.__mockStorage = storage;
globalThis.__mockSecure = new Map();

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
const wishlist = await import('../src/store/wishlist.js');
const address = await import('../src/store/address.js');
const searchHistory = await import('../src/store/search-history.js');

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

  await new Promise((r) => setTimeout(r, 10));
  const savedUser = JSON.parse(storage.get('@versephone_auth_v1'));
  assert.equal(savedUser.user.username, 'budi');
  assert.equal(savedUser.token, undefined, 'token tidak boleh tersimpan di AsyncStorage');
  assert.equal(globalThis.__mockSecure.get('@versephone_token_v1'), 'tok-abc', 'token di SecureStore');

  auth.clearAuth();
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(auth.getAuthToken(), null);
  assert.equal(globalThis.__mockSecure.has('@versephone_token_v1'), false);
  assert.deepEqual(auth.getAuthHeaders({ A: '1' }), { A: '1' });
});

test('wishlist: tambah tanpa duplikat, hapus, tersimpan', async () => {
  await wishlist.clearWishlistUser();
  wishlist.getWishlist().forEach((i) => wishlist.removeFromWishlist(i.id));
  wishlist.addToWishlist({ id: 'product-1', id_produk: 1, name: 'A' });
  wishlist.addToWishlist({ id: 'product-1', id_produk: 1, name: 'A' });
  wishlist.addToWishlist({ id: 'product-2', id_produk: 2, name: 'B' });
  assert.equal(wishlist.getWishlist().length, 2);

  wishlist.removeFromWishlist('product-1');
  assert.deepEqual(wishlist.getWishlist().map((i) => i.id), ['product-2']);

  await new Promise((r) => setTimeout(r, 10));
  const raw = storage.get('verse_wishlist_guest');
  assert.ok(raw, 'wishlist guest tersimpan di AsyncStorage');
  assert.equal(JSON.parse(raw)[0].id, 'product-2');
});

test('address: tersinkron ke /api/alamat per user (GET/POST/PUT)', async () => {
  const calls = [];
  let nextId = 56;
  globalThis.fetch = async (url, opts = {}) => {
    calls.push({ url: String(url), method: opts.method || 'GET', body: opts.body, headers: opts.headers });
    if (opts.method === 'POST') return { ok: true, json: async () => ({ id_alamat: nextId }) };
    if (opts.method === 'PUT' || opts.method === 'DELETE') return { ok: true, json: async () => ({ ok: true }) };
    return {
      ok: true,
      json: async () => ([{
        id_alamat: 55, label_alamat: 'Kantor', nama_penerima: 'Budi', no_hp_penerima: '0812',
        alamat_lengkap: 'Jl A', kota_kecamatan: '', kode_pos: '', latitude: '-6.2', longitude: '106.8', is_primary: 1,
      }]),
    };
  };

  await address.clearAddressUser();
  await address.setAddressUser({ id_user: 9 }, 'tok-addr');
  const initial = address.getAddresses();
  assert.equal(initial.length, 1);
  assert.equal(initial[0].name, 'Budi');
  assert.equal(initial[0].serverId, 55);
  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].headers.Authorization, 'Bearer tok-addr');

  const added = await address.addAddress({ name: 'Sari', phone: '0813', label: 'Rumah', detail: 'Jl B', latitude: -6.1, longitude: 106.7 });
  assert.equal(added.id, '56');
  const post = calls.find((c) => c.method === 'POST');
  const body = JSON.parse(post.body);
  assert.equal(body.nama_penerima, 'Sari');
  assert.equal(body.alamat_lengkap, 'Jl B');
  assert.equal(body.latitude, -6.1);
  assert.equal(body.longitude, 106.7);

  await address.updateAddress('55', { name: 'Budi', phone: '0812', label: 'Kantor', detail: 'Jl A baru', isDefault: true });
  const put = calls.find((c) => c.method === 'PUT');
  assert.ok(put.url.endsWith('/api/alamat/55'));
  assert.equal(JSON.parse(put.body).alamat_lengkap, 'Jl A baru');
});

test('address: GPS gagal tidak mengisi nama/telepon palsu', async () => {
  await assert.rejects(() => address.detectCurrentLocationAddress(), /Izin lokasi ditolak/);
});

test('search-history: dedupe case-insensitive, max 10, hapus & clear', () => {
  searchHistory.clearSearchHistory();
  searchHistory.addSearchHistory('Samsung');
  searchHistory.addSearchHistory('  samsung ');
  searchHistory.addSearchHistory('Apple');
  assert.deepEqual(searchHistory.getSearchHistory(), ['Apple', 'samsung']);
  assert.equal(searchHistory.getSearchHistory().length, 2);

  for (let i = 0; i < 12; i += 1) searchHistory.addSearchHistory(`hp-${i}`);
  assert.equal(searchHistory.getSearchHistory().length, 10);

  searchHistory.removeSearchHistory('hp-11');
  assert.equal(searchHistory.getSearchHistory().includes('hp-11'), false);
  searchHistory.clearSearchHistory();
  assert.deepEqual(searchHistory.getSearchHistory(), []);
});
