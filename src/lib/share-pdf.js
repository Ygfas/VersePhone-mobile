import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as FileSystem from 'expo-file-system/legacy';
import { Platform } from 'react-native';

const { StorageAccessFramework } = FileSystem;

// Nama file yang aman untuk filesystem & enak dibaca di share sheet.
function pdfFileName(name) {
  const clean = String(name || 'Bukti')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  return `${clean || 'Bukti'}.pdf`;
}

// PDF dari expo-print ditulis ke folder internal modul (di Expo Go beda dengan
// FileSystem.cacheDirectory), jadi expo-sharing menolaknya:
// "Not allowed to read file under given URL". Solusinya: ambil base64-nya lalu
// tulis ulang PDF ke cache aplikasi.
async function writeReadablePdf(html, fileName) {
  const printed = await Print.printToFileAsync({ html, base64: true });
  const dest = FileSystem.cacheDirectory ? `${FileSystem.cacheDirectory}${fileName}` : null;

  if (!dest) return printed?.uri ? { uri: printed.uri, base64: printed.base64 || null } : null;

  try {
    if (printed?.base64) {
      await FileSystem.writeAsStringAsync(dest, printed.base64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      return { uri: dest, base64: printed.base64 };
    }
    if (printed?.uri) {
      await FileSystem.deleteAsync(dest, { idempotent: true }).catch(() => {});
      await FileSystem.copyAsync({ from: printed.uri, to: dest });
      return { uri: dest, base64: null };
    }
  } catch {
    // Gagal menyalin: pakai URI asli sebagai upaya terakhir.
  }

  return printed?.uri ? { uri: printed.uri, base64: printed.base64 || null } : null;
}

// Unduh sungguhan di Android: pengguna memilih folder (default Download) lewat
// Storage Access Framework, lalu PDF ditulis ke sana — tidak perlu izin
// storage dan tidak lewat expo-sharing sama sekali.
async function saveToDownloads(file, fileName) {
  try {
    const base64 =
      file.base64 ||
      (await FileSystem.readAsStringAsync(file.uri, { encoding: FileSystem.EncodingType.Base64 }));
    // Picker dibuka langsung di folder Download (bukan root storage).
    const dir = await StorageAccessFramework.requestDirectoryPermissionsAsync(
      StorageAccessFramework.getUriForDirectoryInRoot('Download')
    );
    if (!dir?.granted) return 'cancelled';
    const target = await StorageAccessFramework.createFileAsync(
      dir.directoryUri,
      fileName.replace(/\.pdf$/i, ''),
      'application/pdf'
    );
    await FileSystem.writeAsStringAsync(target, base64, {
      encoding: FileSystem.EncodingType.Base64,
    });
    return 'saved';
  } catch {
    return 'error';
  }
}

// Android: PDF disimpan langsung (SAF). Kalau SAF tidak tersedia/gagal, file
// sudah ada di cache aplikasi sehingga share sheet aman dipakai. Fallback
// terakhir: dialog cetak Android yang punya opsi "Simpan sebagai PDF".
// iOS: share sheet (Save to Files). Fallback terakhir: dialog cetak.
// Return: 'download' | 'cancelled' | 'share' | 'print'.
export async function shareOrSavePdf(
  html,
  { dialogTitle = 'Bukti PDF', fileName, UTI = '.pdf', mimeType = 'application/pdf' } = {}
) {
  const name = pdfFileName(fileName || dialogTitle);
  const file = await writeReadablePdf(html, name);

  if (!file) {
    await Print.printAsync({ html });
    return 'print';
  }

  if (Platform.OS === 'android') {
    const status = await saveToDownloads(file, name);
    if (status === 'saved') return 'download';
    if (status === 'cancelled') return 'cancelled';

    // File sudah di cache aplikasi, jadi share sheet aman dipakai.
    if (await Sharing.isAvailableAsync()) {
      try {
        await Sharing.shareAsync(file.uri, { mimeType, dialogTitle, UTI });
        return 'share';
      } catch {
        // jatuh ke dialog cetak di bawah
      }
    }

    await Print.printAsync({ html });
    return 'print';
  }

  if (await Sharing.isAvailableAsync()) {
    try {
      await Sharing.shareAsync(file.uri, { mimeType, dialogTitle, UTI });
      return 'share';
    } catch {
      // jatuh ke dialog cetak
    }
  }

  await Print.printAsync({ html });
  return 'print';
}
