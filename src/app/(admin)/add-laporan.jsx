import { useEffect } from 'react';
import { useRouter } from 'expo-router';

export default function AddLaporanRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/(admin)/laporan');
  }, [router]);
  return null;
}
