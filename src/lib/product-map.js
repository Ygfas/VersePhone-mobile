// Helper bersama untuk memetakan produk dari API (/api/product, /api/product/search)
// ke bentuk yang dipakai layar. Tanpa dependensi RN supaya bisa diuji lewat Node.

export function slugify(value) {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Harga di DB disimpan dalam juta (mis. "31.08" = Rp 31.080.000).
export function hargaKeRupiah(harga) {
  return Math.round((parseFloat(harga) || 0) * 1000000);
}

// `gambar` dari API bisa berupa URL absolut, path "/api/...", atau base64 mentah.
// Kalau kosong dan fallbackId ada, pakai endpoint gambar berdasarkan id_produk.
export function resolveProductImage(rawImage, base, { cacheBust = false, fallbackId = null } = {}) {
  const bust = cacheBust ? `?v=${Date.now()}` : '';
  const raw = typeof rawImage === 'string' ? rawImage.trim() : '';
  if (raw) {
    if (raw.startsWith('http')) return raw;
    if (raw.startsWith('/')) return `${base}${raw}${bust}`;
    return `data:image/jpeg;base64,${raw}`;
  }
  if (fallbackId != null && fallbackId !== '') {
    return `${base}/api/product/image/${fallbackId}${bust}`;
  }
  return null;
}

// Petakan array produk dari /api/product ke bentuk yang dipakai layar.
export function petakanProdukApi(data, base) {
  return (Array.isArray(data) ? data : [])
    .map((item) => {
      try {
        const image = resolveProductImage(item?.gambar, base, { cacheBust: true });
        const jenis = item?.jenis || item?.nama || '';
        return {
          id: item?.id_produk,
          brand: item?.nama || 'Brand',
          name: jenis || 'Product',
          price: hargaKeRupiah(item?.harga),
          stock: item?.stok ?? 0,
          image,
          slug: slugify(jenis),
          rating: Number(item?.rating_average || 0),
          reviewCount: Number(item?.review_count || 0),
          category: item?.kategori || '',
          categorySlug: item?.kategori_slug || '',
        };
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

// Petakan array brand dari /api/brand (logo jadi URL absolut).
export function petakanBrandApi(data, base) {
  return (Array.isArray(data) ? data : [])
    .map((b, idx) => ({
      id: b?.id || idx,
      name: b?.nama || '',
      logo: b?.logo ? resolveProductImage(b.logo, base) : null,
    }))
    .filter((b) => b.name);
}

