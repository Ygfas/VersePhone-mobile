import { fetchJson } from '../api';

describe('fetchJson', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('mengembalikan JSON saat response ok', async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ hello: 'dunia' }),
    }));
    await expect(fetchJson('http://x/api')).resolves.toEqual({ hello: 'dunia' });
  });

  test('melempar Error ber-status saat HTTP gagal', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 401,
      json: async () => ({ message: 'Sesi habis' }),
    }));
    await expect(fetchJson('http://x/api')).rejects.toMatchObject({
      message: 'Sesi habis',
      status: 401,
    });
  });

  test('pesan default saat body error bukan JSON', async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 500,
      json: async () => {
        throw new Error('bukan json');
      },
    }));
    await expect(fetchJson('http://x/api')).rejects.toMatchObject({
      message: 'HTTP 500',
      status: 500,
    });
  });

  test('204 mengembalikan null', async () => {
    global.fetch = jest.fn(async () => ({ ok: true, status: 204 }));
    await expect(fetchJson('http://x/api')).resolves.toBeNull();
  });

  test('timeout menghasilkan pesan koneksi', async () => {
    global.fetch = jest.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => {
            const err = new Error('aborted');
            err.name = 'AbortError';
            reject(err);
          });
        })
    );
    await expect(fetchJson('http://x/api', {}, 20)).rejects.toThrow(/tidak merespons/i);
  });
});
