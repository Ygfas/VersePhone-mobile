import React from 'react';
import { Text as RNText } from 'react-native';
import { useTranslatedText } from '../store/language-store';

// Semua <Text> aplikasi memakai komponen ini, bukan Text dari react-native.
// Teks Indonesia otomatis diterjemahkan saat bahasa English — termasuk teks
// statis, teks dari server/DB, dan angka yang menempel pada kalimat.
function TranslatedString({ value }) {
  // Kamus tampil instan; teks lain (data DB) menyusul lewat fallback jaringan.
  return useTranslatedText(value);
}

function translateChildren(children) {
  return React.Children.map(children, (child) => {
    if (typeof child === 'string') return <TranslatedString value={child} />;
    if (Array.isArray(child)) return translateChildren(child);
    return child;
  });
}

export default function Text({ children, translate = true, ...props }) {
  // translate={false}: teks sudah dalam bahasa target (mis. konten EN statis),
  // jangan lewatkan lagi ke kamus/jaringan.
  return <RNText {...props}>{translate ? translateChildren(children) : children}</RNText>;
}
