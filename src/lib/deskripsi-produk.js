// Deskripsi panjang otomatis untuk produk yang deskripsinya belum diisi admin.
// Semua kalimat disusun dari spesifikasi asli (tidak mengarang angka).
// Hasilnya diterjemahkan lewat AI (useAiTranslatedText), jadi tidak lewat kamus.
export function buatDeskripsiProduk(p) {
  if (!p) return '';
  const brand = p.brand || '';
  const model = p.title || '';
  const s = p.specs || {};
  const nama =
    brand && model && !model.toLowerCase().startsWith(brand.toLowerCase())
      ? `${brand} ${model}`
      : model || brand || 'Produk ini';
  const kalimat = [];

  kalimat.push(
    `${nama} hadir sebagai pilihan smartphone modern untuk pengguna yang menginginkan perangkat cepat, andal, dan siap pakai sehari-hari. Dirancang dengan gaya premium, ponsel ini nyaman digenggam sekaligus tangguh untuk aktivitas kerja, belajar, streaming, hingga gaming.`
  );

  const performa = [];
  if (s['Processor (SoC)'] && s['Processor (SoC)'] !== '-') performa.push(`ditenagai prosesor ${s['Processor (SoC)']}`);
  if (s.RAM) performa.push(`RAM ${s.RAM}`);
  if (s['Internal Storage (ROM)']) performa.push(`penyimpanan internal ${s['Internal Storage (ROM)']}`);
  if (performa.length) {
    kalimat.push(
      `Dari sisi performa, ${nama} ${performa.join(', ')}. Kombinasi ini membuat aplikasi terbuka dengan mulus, perpindahan antar-aplikasi terasa responsif, dan ruang penyimpanan cukup lega untuk foto, video, serta aplikasi favorit.`
    );
  }

  const kamera = [];
  const belakang = s['Kamera Belakang'] || s['Kamera Utama'];
  const depan = s['Kamera Depan'] || s['Selfie Camera'];
  if (belakang && belakang !== '-') kamera.push(`kamera belakang ${belakang}`);
  if (depan && depan !== '-') kamera.push(`kamera depan ${depan}`);
  if (kamera.length) {
    kalimat.push(
      `Untuk fotografi, ${nama} dibekali ${kamera.join(' dan ')}. Hasil jepretan tajam di kondisi terang, dengan warna yang natural dan detail yang baik untuk dibagikan ke media sosial.`
    );
  }

  const daya = [];
  if (s['Kapasitas Baterai'] && s['Kapasitas Baterai'] !== '-') daya.push(`baterai ${s['Kapasitas Baterai']}`);
  if (s['Daya Charging'] && s['Daya Charging'] !== '-') daya.push(`pengisian daya ${s['Daya Charging']}`);
  if (s['Sistem Operasi'] && s['Sistem Operasi'] !== '-') daya.push(`sistem operasi ${s['Sistem Operasi']}`);
  if (s['Jaringan'] && s['Jaringan'] !== '-') daya.push(`dukungan jaringan ${s['Jaringan']}`);
  if (daya.length) {
    kalimat.push(
      `Kebutuhan daya dan konektivitas ditangani oleh ${daya.join(', ')}. ${nama} siap menemani aktivitas seharian tanpa sering rewel soal pengisian ulang.`
    );
  }

  const warna = (p.colors || []).map((c) => String(c || '').trim()).filter(Boolean);
  if (warna.length) {
    kalimat.push(
      `Tersedia dalam pilihan warna ${warna.join(', ')}, sehingga kamu bisa memilih varian yang paling sesuai dengan gaya pribadi.`
    );
  }

  kalimat.push(
    `Setiap unit ${nama} di VersePhone adalah produk baru, bersegel, dan bergaransi resmi distributor selama 12 bulan. Stok terbatas, jadi pastikan kamu memilih varian RAM, penyimpanan, dan warna yang diinginkan sebelum checkout.`
  );
  return kalimat.join('\n\n');
}
