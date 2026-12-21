import React, { useState, useRef, useEffect, useMemo } from 'react';
import { View, StyleSheet, ActivityIndicator, TouchableOpacity } from 'react-native';
import Text from '../components/Text.jsx';
import { WebView } from 'react-native-webview';
import { TopAppBar } from '../components/TopAppBar';
import { useThemeMode } from '../store/theme-store';
import { useRouter } from 'expo-router';
import { setPendingMapLocation, reverseGeocode } from '../store/address';
import { tr, useLanguage } from '../store/language-store';
import { useAuth } from '../store/auth';
import LoginGate from '../components/LoginGate';

// Teks di dalam WebView tidak lewat komponen Text, jadi diterjemahkan di sini.
const buildMapHtml = (t) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>${t('Pilih Lokasi')}</title>
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    body { margin: 0; padding: 0; height: 100vh; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    #map { height: 100vh; width: 100vw; }
    .info-panel { position: absolute; top: 10px; left: 10px; right: 10px; background: white; padding: 12px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.15); z-index: 1000; }
    .info-panel h3 { margin: 0 0 8px; font-size: 14px; color: #1a1a1a; }
    .info-panel p { margin: 4px 0; font-size: 12px; color: #666; }
    .coords { font-family: monospace; background: #f5f5f5; padding: 4px 8px; border-radius: 4px; }
    .btn-confirm { position: absolute; bottom: 20px; left: 50%; transform: translateX(-50%); background: #2196F3; color: white; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 14px; box-shadow: 0 2px 8px rgba(33,150,243,0.4); z-index: 1000; }
    .btn-confirm:disabled { background: #90caf9; box-shadow: none; }
    .marker-popup { padding: 8px; min-width: 200px; }
    .marker-popup .address { font-weight: 600; margin-bottom: 4px; }
    .marker-popup .coords { font-size: 11px; color: #666; }
  </style>
</head>
<body>
  <div id="map"></div>
  <div class="info-panel" id="infoPanel">
    <h3>${t('Pilih Lokasi di Peta')}</h3>
    <p>${t('Geser peta untuk memilih lokasi. Titik merah = lokasi terpilih.')}</p>
    <p class="coords" id="coordsDisplay">${t('Menunggu lokasi...')}</p>
  </div>
  <button class="btn-confirm" id="confirmBtn" disabled>${t('Gunakan Lokasi Ini')}</button>

  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    // Default to Jakarta
    const DEFAULT_LAT = -6.2088;
    const DEFAULT_LNG = 106.8456;

    let map = null;
    let marker = null;
    let selectedLat = DEFAULT_LAT;
    let selectedLng = DEFAULT_LNG;
    let hasSelection = false;

    const infoPanel = document.getElementById('infoPanel');
    const coordsDisplay = document.getElementById('coordsDisplay');
    const confirmBtn = document.getElementById('confirmBtn');

    if (typeof L !== 'undefined') {
      map = L.map('map').setView([DEFAULT_LAT, DEFAULT_LNG], 13);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);
    } else {
      coordsDisplay.textContent = '${t('Gagal memuat peta. Coba lagi atau gunakan GPS otomatis.')}';
    }

    function updateMarker(lat, lng) {
      selectedLat = lat;
      selectedLng = lng;
      hasSelection = true;

      if (map) {
        if (marker) {
          marker.setLatLng([lat, lng]);
        } else {
          marker = L.marker([lat, lng], { draggable: true }).addTo(map);
          marker.on('dragend', function(e) {
            const pos = e.target.getLatLng();
            updateMarker(pos.lat, pos.lng);
          });
        }
        map.panTo([lat, lng], { animate: true });
      }
      coordsDisplay.textContent = 'Lat: ' + lat.toFixed(6) + ', Lng: ' + lng.toFixed(6);
      confirmBtn.disabled = false;

      // Reverse geocode using Nominatim (hanya untuk tampilan; alamat final diambil di aplikasi)
      fetch('https://nominatim.openstreetmap.org/reverse?format=json&lat=' + lat + '&lon=' + lng + '&addressdetails=1&accept-language=id')
        .then(r => r.json())
        .then(data => {
          if (data && data.display_name) {
            coordsDisplay.textContent = data.display_name;
            if (marker) {
              marker.bindPopup('<div class="marker-popup"><div class="address">' + data.display_name + '</div><div class="coords">Lat: ' + lat.toFixed(6) + ', Lng: ' + lng.toFixed(6) + '</div></div>').openPopup();
            }
          }
        })
        .catch(() => {});
    }

    if (map) {
      map.on('click', function(e) {
        updateMarker(e.latlng.lat, e.latlng.lng);
      });
    }

    // Get user's current location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(function(pos) {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        updateMarker(lat, lng);
        if (map) map.setView([lat, lng], 16);
      }, function() {
        // Use default
      }, { enableHighAccuracy: true, timeout: 10000 });
    }

    // Confirm button
    confirmBtn.addEventListener('click', function() {
      if (hasSelection) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'LOCATION_SELECTED',
          latitude: selectedLat,
          longitude: selectedLng,
          address: coordsDisplay.textContent
        }));
      }
    });

    // Handle messages from React Native
    document.addEventListener('message', function(e) {
      try {
        const data = JSON.parse(e.data);
        if (data.type === 'SET_LOCATION' && map) {
          updateMarker(data.latitude, data.longitude);
          map.setView([data.latitude, data.longitude], 16);
        }
      } catch (err) {}
    });
  </script>
</body>
</html>
`;

export default function PilihLokasiPetaScreen() {
  const router = useRouter();
  const isDark = useThemeMode();
  const lang = useLanguage();
  const { user } = useAuth();
  // Bangun ulang HTML hanya saat bahasa berganti, supaya peta tidak reload tiap render.
  // `lang` sengaja jadi pemicu meski tidak dipakai langsung di callback.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const mapHtml = useMemo(() => buildMapHtml(tr), [lang]);
  const webViewRef = useRef(null);
  const submitting = useRef(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [webKey, setWebKey] = useState(0);

  useEffect(() => {
    // Set dark mode CSS if needed
  }, [isDark]);

  const onMessage = async (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'LOCATION_SELECTED' && !submitting.current) {
        submitting.current = true;
        const latitude = Number(data.latitude);
        const longitude = Number(data.longitude);
        // Alamat diambil lewat jalur yang sama dengan "Lokasi Saat Ini" (expo-location).
        let detail = await reverseGeocode(latitude, longitude);
        if ((!detail || detail.startsWith('Lat:')) && data.address && !String(data.address).startsWith('Lat:')) {
          detail = String(data.address);
        }
        setPendingMapLocation({
          detail: detail || '',
          latitude,
          longitude,
        });
        router.back();
      }
    } catch (e) {
      console.warn('Map message parse error:', e);
    }
  };

  const onLoad = () => {
    setLoadError(false);
    setLoading(false);
  };

  const onError = (err) => {
    console.warn('WebView error:', err);
    setLoading(false);
    setLoadError(true);
  };

  const retryLoad = () => {
    setLoadError(false);
    setLoading(true);
    setWebKey((k) => k + 1);
  };

  if (!user) {
    return (
      <View style={styles.container}>
        <TopAppBar title="Pilih di Peta" leftIcon="arrow-back" />
        <LoginGate message="Login terlebih dahulu untuk memilih lokasi di peta." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <TopAppBar title="Pilih di Peta" leftIcon="arrow-back" />
      <View style={styles.webViewContainer}>
        <WebView
          key={webKey}
          ref={webViewRef}
          originWhitelist={['*']}
          source={{ html: mapHtml }}
          onMessage={onMessage}
          onLoad={onLoad}
          onError={onError}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          geolocationEnabled={true}
          mixedContentMode="always"
          style={styles.webView}
          scalesPageToFit={true}
          scrollEnabled={true}
          allowsInlineMediaPlayback={true}
        />
        {loading && !loadError && (
          <View style={styles.loadingOverlay}>
            <ActivityIndicator size="large" color="#2196F3" />
            <Text style={styles.loadingText}>Memuat peta...</Text>
          </View>
        )}
        {loadError && (
          <View style={styles.loadingOverlay}>
            <Text style={styles.errorTitle}>Gagal memuat peta. Coba lagi atau gunakan GPS otomatis.</Text>
            <TouchableOpacity onPress={retryLoad} activeOpacity={0.8} style={styles.retryBtn}>
              <Text style={styles.retryText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  webViewContainer: { flex: 1 },
  webView: { flex: 1 },
  loadingOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 24,
    zIndex: 100,
  },
  loadingText: { marginTop: 12, fontSize: 14, color: '#666' },
  errorTitle: { fontSize: 14, color: '#666', textAlign: 'center' },
  retryBtn: {
    marginTop: 16,
    backgroundColor: '#2196F3',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
